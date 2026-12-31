//! Single, cancellable inference lane per reader. No inference or filesystem
//! access on the render thread. A full reply slot backpressures the worker.
use crate::{Page, enhance::*, session};
use anyhow::{Context, Result, ensure};
use rossi_reader_engine::{
    BookHandle, PagePixels, ViewState,
    enhance::super_resolution_targets,
    super_resolution::{self as sr, Input},
};
use std::{
    collections::VecDeque,
    path::PathBuf,
    sync::{Arc, atomic::{AtomicBool,Ordering}, mpsc},
};

#[derive(Clone)]
pub(crate) enum Inputs {
    Local(Arc<BookHandle>),
    Remote(Arc<Vec<Page>>, String),
    #[cfg(feature="image-viewport")]
    Archive(u32),
}

impl Inputs {
    fn get(&self, page: usize, stop: &AtomicBool) -> Result<Input> {
        match self {
            Self::Local(book) => book.enhancement_input(page,stop),
            Self::Remote(pages, source) => {
                let entry = pages.get(page).context("unknown page")?;
                ensure!(!entry.standalone, "media page");
                let path = session::resolve(&entry.src,source)?;
                ensure!(!stop.load(Ordering::Acquire), "superseded");
                Ok(Input::Encoded(std::fs::read(path)?))
            }
            #[cfg(feature="image-viewport")]
            Self::Archive(id) => crate::local_viewport::input(*id,page),
        }
    }
}

#[derive(Clone,Debug,PartialEq)]
pub(crate) struct Plan {
    pub views: Vec<ViewState>,
    pub visible: usize,
    pub options: Options,
}
impl Plan {
    pub fn new(mut views:Vec<ViewState>, options:Options, position:usize, count:usize,
        distances:(usize,usize), source: impl Fn(usize)->usize) -> Self {
        let visible=views.len();
        if let Some(template)=views.first().copied() {
            for i in super_resolution_targets(position,count,distances.0,distances.1) {
                let page=source(i);
                if !views.iter().any(|v| v.page==page) {
                    views.push(ViewState{page,..template});
                }
            }
        }
        Self {views,visible,options}
    }
}

pub(crate) enum Output {
    Texture(Arc<PagePixels>),
    File(tempfile::NamedTempFile,(u32,u32)),
}

pub(crate) enum Status {
    Processing,
    Ready(Output),
    Skipped(&'static str),
    Failed(String),
}
pub(crate) struct Update {
    pub page:usize,
    pub source:(u32,u32),
    pub status:Status,
}

struct Job {
    plan:Plan,
    stop:Arc<AtomicBool>,
}

pub(crate) struct Pipeline {
    jobs:mpsc::Sender<Job>,
    replies:mpsc::Receiver<(Arc<AtomicBool>,Update)>,
    active:Option<Job>,
}
impl Drop for Pipeline {
    fn drop(&mut self) {
        self.cancel();
    }
}
impl Pipeline {
    pub fn new(inputs:Inputs, files:bool, wake:impl Fn()+Send+'static) -> Self {
        let (jobs,rx)=mpsc::channel::<Job>();
        let (tx,replies)=mpsc::sync_channel(1);
        std::thread::spawn(move || {
            let root=crate::sr_prefs::root().map(|p| p.join("models/super_resolution/mimage_onnx"));
            let mut cache=Cache::default();
            while let Ok(job)=rx.recv() {
                let Job{plan,stop}=job;
                if stop.load(Ordering::Acquire) {continue}
                if plan.views.is_empty() {
                    cache=Cache::default();
                    sr::release_sessions();
                    continue;
                }
                let current=|| !stop.load(Ordering::Acquire);
                for (i,view) in plan.views.iter().enumerate() {
                    if !current() { break; }
                    let visible=i<plan.visible;
                    let publish=|source,status| {
                        if visible && current() && tx.send((stop.clone(),Update{page:view.page,source,status})).is_ok() {
                            wake();
                        }
                    };
                    let mut size=(0,0);
                    let run=|| -> Result<()> {
                        let cached=cache.lookup(view.page,&plan.options);
                        let input=if cached.is_none() {Some(inputs.get(view.page,&stop)?)} else {None};
                        size=match &input {
                            Some(input)=>input.size()?,
                            None=>cached.as_ref().map(|p|(p.source_width,p.source_height)).unwrap(),
                        };
                        if !current() {return Ok(())}
                        if let Some(reason)=skipped(*view,size,&plan.options) {
                            publish(size,Status::Skipped(reason));
                            return Ok(());
                        }
                        let pixels=if let Some(hit)=cached {hit} else {
                            publish(size,Status::Processing);
                            let original=input.unwrap().decode()?;
                            ensure!(size==(original.width,original.height),"source size changed");
                            let p=Arc::new(sr::enhance(&original,root.as_deref().context("missing Rossi root")?,
                                plan.options.model.as_deref(),plan.options.denoise,&current)?);
                            if !current() {return Ok(())}
                            cache.put(view.page,plan.options.clone(),p.clone());
                            p
                        };
                        if visible && current() {
                            let out=if files {
                                let tmp=tempfile::Builder::new().suffix(".png").tempfile()?;
                                image::save_buffer_with_format(tmp.path(),&pixels.rgba,pixels.width,pixels.height,
                                    image::ColorType::Rgba8,image::ImageFormat::Png)?;
                                Output::File(tmp,(pixels.width,pixels.height))
                            } else {
                                Output::Texture(pixels)
                            };
                            publish(size,Status::Ready(out));
                        }
                        Ok(())
                    };
                    match std::panic::catch_unwind(std::panic::AssertUnwindSafe(run)) {
                        Ok(Ok(()))=>{},
                        Ok(Err(e))=>publish(size,Status::Failed(e.to_string())),
                        Err(_)=>publish(size,Status::Failed("model runtime failure".into())),
                    }
                }
            }
        });
        Self{jobs,replies,active:None}
    }

    pub fn submit(&mut self,plan:Plan)->bool {
        if self.active.as_ref().is_some_and(|j|j.plan==plan) {return false}
        self.cancel();
        let stop=Arc::new(AtomicBool::new(false));
        self.active=Some(Job{plan:plan.clone(),stop:stop.clone()});
        let _=self.jobs.send(Job{plan,stop});
        true
    }
    pub fn cancel(&mut self) {
        if let Some(job)=self.active.take() {job.stop.store(true,Ordering::Release);}
        while self.replies.try_recv().is_ok() {}
    }
    pub fn poll(&self)->Option<Update> {
        while let Ok((stop,reply))=self.replies.try_recv() {
            if !stop.load(Ordering::Acquire) {return Some(reply)}
        }
        None
    }
}

fn skipped(view: ViewState, size:(u32,u32), options:&Options)->Option<&'static str> {
    let (w,h)=size;
    if let Some(model)=&options.model {
        let rect=view.placement(size,(0.,0.));
        if let UpscaleGateDecision::Skip(reason)=evaluate_upscale_gate(w,h,
            rect.width.round() as u32,rect.height.round() as u32,model_scale(model),options.force) {
            return Some(reason)
        }
    } else if u64::from(w)*u64::from(h)>MAX_UPSCALE_OUTPUT_PIXELS {
        return Some("exceeds_48mp_cap")
    }
    None
}

#[derive(Default)]
struct Cache(VecDeque<(usize,Options,Arc<PagePixels>)>);
impl Cache {
    fn lookup(&mut self,page:usize,options:&Options)->Option<Arc<PagePixels>> {
        let i=self.0.iter().position(|(p,o,_)|*p==page && o.model==options.model && o.denoise==options.denoise)?;
        let entry=self.0.remove(i)?;
        let pixels=entry.2.clone();
        self.0.push_back(entry);
        Some(pixels)
    }
    fn put(&mut self,page:usize,options:Options,pixels:Arc<PagePixels>) {
        let budget=if wulfperl::compute_budget::is_low_memory_budget(){64<<20}else{192<<20};
        if pixels.byte_len()>budget {return}
        self.0.push_back((page,options,pixels));
        while self.0.len()>6 || self.0.iter().map(|(_,_,p)|p.byte_len()).sum::<usize>()>budget {
            self.0.pop_front();
        }
    }
}
