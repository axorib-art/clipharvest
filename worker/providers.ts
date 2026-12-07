/**
 * ClipHarvest provider registry.
 *
 * A provider may only be added here if it uses a permitted integration:
 * an official public endpoint (e.g. oEmbed) or a documented authorised
 * flow. Scraping page HTML, replaying session cookies, bypassing login
 * walls/DRM, or extracting media streams are explicitly out of scope.
 */

export interface Provider {
  id: string;
  name: string;
  /** Hostnames (exact or parent domain) that identify this platform. */
  hosts: string[];
  /** Official oEmbed endpoint base, if the platform provides one publicly. */
  oembedEndpoint?: string;
  /** Authorised ways for owners to save their content. */
  officialSteps: string[];
  /** Honest explanation shown when no file can be provided. */
  unsupportedMessage: string;
  /** What official access would be required for real file downloads. */
  requiredIntegration: string;
  /** Official oEmbed can return a playable embed for this platform. */
  embedPlayback: boolean;
}

export const PROVIDERS: Provider[] = [
  {
    id: "tiktok",
    name: "TikTok",
    hosts: ["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"],
    oembedEndpoint: "https://www.tiktok.com/oembed",
    officialSteps: [
      "In the TikTok app, open your own video, tap Share, then Save video (when downloads are enabled for the post).",
      "On desktop, open your profile on tiktok.com, open the video, and use the download option in the video menu where TikTok offers it.",
      "For a full backup, request your data archive in TikTok Settings → Privacy → Download your data.",
    ],
    unsupportedMessage:
      "Platform detected: TikTok does not provide a public API that lets third-party sites fetch video files, so ClipHarvest cannot extract the MP4 from this page link. Use TikTok's authorised save options for your own content below.",
    requiredIntegration:
      "TikTok for Developers app approval with Login Kit / Content Posting API access for the creator's own account; TikTok offers no public API for downloading arbitrary video files.",
    embedPlayback: true,
  },
  {
    id: "instagram",
    name: "Instagram",
    hosts: ["instagram.com", "instagr.am"],
    officialSteps: [
      "For your own Reel: open it, tap the three-dot menu, and choose Download where Instagram offers it.",
      "For everything at once: Settings → Accounts Centre → Your information and permissions → Download your information.",
      "For your own Stories: open Archive in your profile to re-save Story media.",
    ],
    unsupportedMessage:
      "Platform detected: Meta does not offer a public API for third-party sites to download Instagram media files, and scraping would violate Instagram's terms. Use Instagram's authorised options for your own content below.",
    requiredIntegration:
      "A Meta developer app approved for Instagram oEmbed / Graph API access with the media owner's authorization; no public download API exists for third-party sites.",
    embedPlayback: true,
  },
  {
    id: "facebook",
    name: "Facebook",
    hosts: ["facebook.com", "fb.watch", "fb.com"],
    officialSteps: [
      "Your own uploads: profile → Videos → open the video → three-dot menu → Download video where offered.",
      "Page content: Meta Business Suite → Content → Videos → select the video → download action.",
      "Full archive: Settings → Your Facebook information → Download your information (include Videos).",
    ],
    unsupportedMessage:
      "Platform detected: Meta does not provide third-party websites an API to fetch Facebook video files, so ClipHarvest cannot extract the file from this link. Use Facebook's authorised options for your own uploads below.",
    requiredIntegration:
      "A Meta developer app approved for Facebook oEmbed / Graph API access with the Page or profile owner's authorization; no public download API exists for third-party sites.",
    embedPlayback: true,
  },
  {
    id: "pinterest",
    name: "Pinterest",
    hosts: ["pinterest.com", "pin.it"],
    officialSteps: [
      "Open your created Pin, use the three-dot menu, and choose Download where Pinterest offers it for your own content.",
      "Request a copy of your Pinterest data from Settings → Privacy and data.",
    ],
    unsupportedMessage:
      "Platform detected: Pinterest provides no general public API for third-party Pin media downloads, so ClipHarvest cannot extract the file from this Pin link. Use Pinterest's authorised options for your own Pins below.",
    requiredIntegration:
      "Pinterest API v5 access is not connected: it would need an approved Pinterest developer app, an OAuth token with the pins:read scope for an account that can access the Pin, and Pinterest granting the restricted video_url feature to the organization and asset — without all three, Get Pin returns video_url: null.",
    embedPlayback: true,
  },
  {
    id: "reddit",
    name: "Reddit",
    hosts: ["reddit.com", "redd.it", "v.redd.it"],
    oembedEndpoint: "https://www.reddit.com/oembed",
    officialSteps: [
      "Open your own post in the Reddit app and use the download option in the share sheet where Reddit offers it.",
      "Request your data export from your Reddit account settings to receive your posts and account data.",
    ],
    unsupportedMessage:
      "Platform detected: Reddit's API terms do not permit third-party sites to redistribute hosted video, so ClipHarvest cannot extract the file from this post link. Use Reddit's authorised options for your own posts below.",
    requiredIntegration:
      "Reddit API access under Reddit's Responsible Builder Policy for the post owner's account; Reddit terms do not permit third-party redistribution of hosted video.",
    embedPlayback: true,
  },
  {
    id: "x",
    name: "X (Twitter)",
    hosts: ["x.com", "twitter.com", "mobile.twitter.com", "t.co"],
    oembedEndpoint: "https://publish.twitter.com/oembed",
    officialSteps: [
      "Request your archive: Settings → Your account → Download an archive of your data (includes your uploaded media).",
      "Check the share sheet in the X app for a save option on your own posts where X offers one.",
    ],
    unsupportedMessage:
      "Platform detected: X provides no free public API for third-party video downloads, so ClipHarvest cannot extract the file from this post link. Use X's authorised archive for your own media below.",
    requiredIntegration:
      "Paid X API access with the post owner's authorization; X provides no free public API for third-party video downloads.",
    embedPlayback: true,
  },
  {
    id: "youtube",
    name: "YouTube",
    hosts: ["youtube.com", "youtu.be", "youtube-nocookie.com"],
    oembedEndpoint: "https://www.youtube.com/oembed",
    officialSteps: [
      "YouTube Studio → Content → video three-dot menu → Download (MP4 of your own upload).",
      "Google Takeout → YouTube → export your channel's videos and metadata in bulk.",
      "For other creators' videos, use YouTube Premium in-app offline downloads or ask the creator for the file.",
    ],
    unsupportedMessage:
      "Platform detected: YouTube's Terms of Service only allow downloading through features YouTube provides, so ClipHarvest does not extract video or audio from YouTube links. Creators can download their own uploads via the authorised options below.",
    requiredIntegration:
      "YouTube Data API access does not permit downloading video files; downloads are only allowed through YouTube's own features (YouTube Studio for creators, Premium offline in-app).",
    embedPlayback: true,
  },
];

export function providerForHost(hostname: string): Provider | undefined {
  const host = hostname.toLowerCase();
  // Pinterest operates many regional domains (pinterest.co.uk, .de, .ca…).
  if (/(^|\.)pinterest\.[a-z]{2,}(\.[a-z]{2})?$/.test(host)) {
    return PROVIDERS.find((p) => p.id === "pinterest");
  }
  return PROVIDERS.find((provider) =>
    provider.hosts.some((h) => host === h || host.endsWith(`.${h}`)),
  );
}
