import { mount, signal } from "nsh";
import { PtiloSiteHomeView, type SitePresetConfig } from "../../../packages/venire-ui/src/components/sites";
const fixture: SitePresetConfig = {
 canonicalKey:"safebooru", instanceId:"booru.safebooru", providerId:"gelbooru",
 name:"Safebooru", iconText:"SA", subtitle:"Safebooru DAPI", archetype:"booru",
 archetypeBadge:"Booru", topBarPageId:"booruHome", defaultHomeTabName:"SEARCH",
 accentColor:"#4F9D69", homeFeeds:["latest"], sorts:["date_desc","date_asc","score_desc","updated_desc"],
 contentTypes:["illustration","video"], booruTitleMode:"SEMANTIC", defaultMaxRating:"GENERAL"
};
function Probe(){
 return <PtiloSiteHomeView preset={fixture} items={[]} isDark={signal(true)} isCompact={signal(false)} testID="safebooru-site-home"/>;
}
mount(Probe);
