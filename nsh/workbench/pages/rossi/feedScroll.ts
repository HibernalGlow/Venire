import { cleanup, effect, untracked, type ScrollEvent, type ScrollProps, type ScrollRef } from "nsh";

import { createFeedAnchor, type CardAnchor } from "./feedAnchor";

// The payload of RossiPages.Checkpoint. Native layout is in points.
export interface FeedPosition {
  anchor?: CardAnchor;
  first: number;
  last: number;
  y: number;
  width: number;
  height: number;
}
const start = (page: number): FeedPosition => ({first:page, last:page, y:0, width:0, height:0});
type Layout = NonNullable<ScrollProps["onLayout"]>;

// The mounted viewport owns only the live scroll sample. Save once when scrolling
// settles, or synchronously before navigation if the user tapped during inertia.
export function createFeedScroll(
  initial?: FeedPosition,
  foreground: () => boolean = () => true,
  commit?: (position: FeedPosition) => boolean,
) {
  let sample = {...(initial ?? start(1))};
  let saved = {...sample};
  let hasCheckpoint = !!initial;
  let disposed = false;
  let binding: ReturnType<typeof bind> | undefined;
  const active = () => !disposed && foreground();
  function flush() {
    if (!commit || !active()) return;
    const {first,last,y,width,height} = sample;
    if (saved.first === first && saved.last === last && saved.y === y &&
        saved.width === width && saved.height === height && saved.anchor === sample.anchor) return;
    const next = {...sample};
    if (commit(next)) { saved = next; hasCheckpoint = true; }
  }
  function replace(page = 1) {
    sample = start(page);
    binding?.reset();
    flush();
  }
  // The button can be pressed before the native wheel/momentum end. Freeze
  // that sample before changing the footer, then pin the latest user position
  // again just before publishing rows. Neither phase replaces the page.
  function beforeAppend() {
    binding?.holdForAppend("request");
    flush();
  }
  function append(page: number) {
    sample.last = page;
    binding?.holdForAppend("layout");
    flush();
  }

  // Bind a single host. Docking or replacing a desktop shell can mount its
  // successor before the previous scroll view has delivered its final events.
  function bind(ready: () => boolean = () => true) {
    let node: ScrollRef | undefined;
    let width = 0, height = 0, content = 0;
    let input = false;
    let lastCommand: number | undefined;
    let waiting = sample.y > 0;
    let retriedZero = false;
    const current = () => binding === host && active();
    let measurement = 0;
    let appendPhase: "request" | "layout" | undefined;
    let corrected: number | undefined;
    function holdForAppend(phase: "request" | "layout") {
      if (!current() || !ready()) return;
      // A gesture begun after the click owns the viewport until it settles.
      if (phase === "layout" && input) return;
      input = false;
      if (!sample.y) return;
      // Once the viewport has changed columns, pin its current position in
      // points before the added rows change the height used for scaling.
      if (width && content > height && sample.width && Math.abs(width - sample.width) > 1) {
        sample.y = Math.max(1, Math.round(Math.min(corrected ?? target(), content - height)));
        sample.width = Math.round(width);
        sample.height = Math.round(content);
      }
      appendPhase = phase;
      if (phase === "layout") lastCommand = undefined;
      retriedZero = false;
    }
    const anchor = createFeedAnchor(key => {
      if (sample.anchor?.key === key) alignCard();
    });
    function alignCard() {
      if (!current() || input || !ready() || !sample.anchor || !node || !height || content <= height) return;
      const ticket = ++measurement;
      anchor.locate(sample.anchor)?.then(y => {
        if (ticket !== measurement || !current() || y == null || input) return;
        corrected = Math.max(0, Math.min(y,content - height));
        restore();
      });
    }
    const target = () => sample.width && sample.height && width && content &&
      Math.abs(width - sample.width) > 1
      ? Math.round(sample.y * content / sample.height) : sample.y;

    // contentOffset is only a mount hint. At that point the list can still be
    // empty, have zero width, or be using the previous column count.
    function restore() {
      if (!current() || input || !ready() || !node || !width || !height || content <= height || !sample.y) return;
      const y = Math.min(corrected ?? target(), content - height);
      if (lastCommand === y) return;
      lastCommand = y;
      waiting = true;
      node.scrollTo({y,animated:false});
    }
    function wake() {
      measurement++;
      corrected = undefined;
      retriedZero = false;
      input = false;
      lastCommand = undefined;
      waiting = sample.y > 0;
      restore();
      alignCard();
    }
    const begin = () => {
      if (!current() || !ready()) return;
      measurement++;
      corrected = undefined;
      retriedZero = false;
      appendPhase = undefined;
      input = true;
      waiting = false;
      lastCommand = undefined;
    };
    const onLayout: Layout = ({bounds:{size}}) => {
      const resized = width !== size.width;
      width = size.width;
      height = size.height;
      if (!width || !height || resized) wake();
      else if (waiting) restore();
    };
    const onContentLayout: Layout = ({bounds:{size}}) => {
      content = size.height;
      if (appendPhase === "layout" && current() && width && height && content > height) {
        const sameWidth = Math.abs(width - sample.width) <= 1;
        // A repeated measurement of the old rows (or a temporary shorter
        // wall) must not consume the restore for the new rows. Deduplicate
        // scroll commands until the wall grows or a gesture takes over.
        if (sameWidth && content <= sample.height) {
          if (content >= sample.y + height - 1) restore();
          return;
        }
        // A native parent Scroll can lose its origin during virtual column
        // replacement without delivering an onScroll event. Reissue even if a
        // previous layout already acknowledged this exact coordinate.
        appendPhase = undefined;
        if (sameWidth) {
          // Keep future column changes relative to the longer document.
          sample.height = Math.round(content);
          flush();
        }
        lastCommand = undefined;
        corrected = undefined;
        waiting = true;
        retriedZero = false;
      }
      if (content > 0) alignCard();
      if (!content) {
        lastCommand = undefined;
        waiting = sample.y > 0;
      } else if (waiting || (sample.width && Math.abs(width - sample.width) > 1)) restore();
    };
    function onScroll({offset, size, contentSize}: ScrollEvent) {
      if (!current() || !ready() || !Number.isFinite(offset.y)) return false;
      if (size && width && Math.abs(width - size.width) > 1) return false;
      if (size && (!size.width || !size.height || !contentSize || contentSize.height <= size.height)) return false;
      const y = Math.max(0, Math.round(offset.y));
      if (!input && sample.y > 0) {
        // Ignore display:none, a temporarily clamped native offset, and our
        // own scrollTo echo. None of them is a new reading position.
        if (!y || appendPhase || waiting || (lastCommand != null && Math.abs(y - lastCommand) <= 1)) {
          if (Math.abs(y - (corrected ?? target())) <= 1) {
            waiting = false;
            retriedZero = false;
          } else if (!y && !retriedZero) {
            // Some hosts apply display changes after the first scroll command.
            // Retry once per layout, even when the viewport kept the same size.
            retriedZero = true;
            lastCommand = undefined;
            restore();
          }
          return false;
        }
        if (contentSize && y < sample.y && contentSize.height < sample.height &&
            y >= contentSize.height - size.height - 1) return false;
      }
      measurement++;
      delete sample.anchor;
      sample.y = y;
      sample.width = y ? Math.round(size?.width ?? width) : 0;
      sample.height = y ? Math.max(y, Math.round(contentSize?.height ?? content)) : 0;
      return true;
    }
    function settle() {
      if (!current()) return;
      input = false;
      const capture = !appendPhase && node && sample.y && !waiting && !sample.anchor ? anchor.capture(node) : undefined;
      if (!capture) { flush(); return; }
      const ticket = ++measurement;
      void capture.then(card => {
        if (ticket !== measurement || !current()) return;
        if (card && sample.y > 0) sample.anchor = card;
        flush();
      });
    }
    const host = {
      holdForAppend,
      tracker: anchor.tracker,
      contentRef: anchor.contentRef,
      contentOffset: {y: sample.y},
      scrollRef: (ref: ScrollRef) => { node = ref; restore(); alignCard(); },
      onLayout, onContentLayout, onScroll,
      onScrollDragStart:begin, onWheel:begin, onScrollEnd:settle, onMomentumEnd:settle,
      reset() {
        measurement++;
        corrected = undefined;
        appendPhase = undefined;
        waiting = input = false;
        lastCommand = undefined;
        if (current()) node?.scrollTo({y:0,animated:false});
      },
    };
    binding = host;
    let visible = false;
    effect(() => {
      const next = current() && ready();
      if (visible !== next) {
        visible = next;
        untracked(wake);
      }
    });
    cleanup(() => {
      if (binding !== host) return;
      flush();
      binding = undefined;
    });
    return host;
  }
  return {bind, flush, replace, beforeAppend, append, hasCheckpoint:() => hasCheckpoint, read:() => ({...sample}),
    dispose() { disposed = true; binding = undefined; }};
}
export type FeedScroll = ReturnType<typeof createFeedScroll>;
