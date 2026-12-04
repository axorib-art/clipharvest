export type Faq = { question: string; answer: string };
export type Feature = { title: string; text: string };

export type ToolPage = {
  slug: string;
  platform: string;
  name: string;
  shortName: string;
  monogram: string;
  tileClass: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  placeholder: string;
  features: Feature[];
  steps: string[];
  officialSteps: string[];
  limits: string[];
  faqs: Faq[];
};

export type Guide = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  toolSlug: string;
  sections: { heading: string; body: string[] }[];
  faqs: Faq[];
};

export type LegalPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: { heading: string; body: string[] }[];
};

const rightsFaq: Faq = {
  question: "Can I download videos that belong to someone else?",
  answer:
    "Only if you have the creator's permission or another legal right to do so. ClipHarvest is built for saving your own uploads, licensed material, and content you are authorised to keep. If in doubt, ask the creator first or use the platform's built-in save/bookmark feature instead.",
};

export const TOOLS: ToolPage[] = [
  {
    slug: "tiktok-downloader",
    platform: "tiktok",
    name: "TikTok Downloader",
    shortName: "TikTok",
    monogram: "♪",
    tileClass: "bg-slate-900 text-white",
    title: "TikTok Downloader — Save Your Own TikTok Videos | ClipHarvest",
    description:
      "Paste a TikTok link to check what can be saved lawfully. ClipHarvest verifies the URL, reads public metadata through TikTok's official oEmbed endpoint, and shows the authorised ways to keep your own videos.",
    h1: "TikTok Downloader",
    intro: [
      "Creators lose originals more often than they admit: a phone upgrade, a cleared camera roll, or a draft that never synced. If you posted the video, you should be able to keep a copy of it. ClipHarvest starts by checking your TikTok link safely — it validates the URL, confirms it really points at TikTok, and reads the public title and author through TikTok's official oEmbed service so you can confirm you pasted the right post.",
      "What ClipHarvest will not do is strip watermarks or pull files through unofficial scrapers. TikTok does not offer a public download API for third-party sites, so instead of pretending otherwise, this tool shows you the authorised routes TikTok itself provides for your own content, and it can save a direct video file link (for example an MP4 you host yourself) in one click.",
    ],
    placeholder: "Paste a TikTok link, e.g. https://www.tiktok.com/@you/video/…",
    features: [
      { title: "Official metadata check", text: "Title, author and thumbnail come from TikTok's own oEmbed endpoint — no scraping, no login, no cookies." },
      { title: "Short-link aware", text: "vm.tiktok.com and vt.tiktok.com share links are recognised and validated like full video URLs." },
      { title: "Your originals first", text: "Guidance focuses on downloading your own uploads at the quality TikTok stored, not re-encoding someone else's post." },
      { title: "No watermark tricks", text: "We do not remove watermarks or attribution. If a save includes TikTok's watermark, that attribution stays." },
    ],
    steps: [
      "Open your video in the TikTok app or on tiktok.com and tap Share, then Copy link.",
      "Paste the link into the box above and confirm you own the video or have permission to save it.",
      "ClipHarvest validates the link and shows the public title and author so you can verify it is the right post.",
      "Follow the authorised save options shown for your own content, or paste a direct MP4 link you control to download it immediately.",
    ],
    officialSteps: [
      "In the TikTok app, open your own video, tap Share, then Save video (available when downloads are enabled for the post).",
      "On desktop, open your profile on tiktok.com, open the video, and use the download option in the video menu where TikTok offers it.",
      "For a full backup, request your data archive in TikTok Settings → Privacy → Download your data.",
    ],
    limits: [
      "Private videos, friends-only posts and region-locked content cannot be accessed — ClipHarvest never asks for your login.",
      "TikTok provides no public API that lets third-party sites fetch video files, so direct file extraction from a TikTok page link is not offered.",
      "Music in a saved video may carry separate rights; owning the video does not automatically license its soundtrack for reuse.",
    ],
    faqs: [
      { question: "Why can't ClipHarvest give me the MP4 directly from a TikTok link?", answer: "TikTok does not publish a download API for third-party websites. Tools that offer one rely on unofficial scraping that can break at any time and may violate TikTok's terms. ClipHarvest uses TikTok's official oEmbed endpoint for metadata and points you to TikTok's own save options for the file itself." },
      { question: "Does this remove the TikTok watermark?", answer: "No. Removing watermarks strips creator attribution, so ClipHarvest does not offer it. If you need a clean copy of your own video, download it from your account or keep your original export." },
      { question: "Do I need to log in to TikTok here?", answer: "Never. ClipHarvest does not ask for TikTok credentials and cannot see private or friends-only videos." },
      rightsFaq,
    ],
  },
  {
    slug: "instagram-downloader",
    platform: "instagram",
    name: "Instagram Downloader",
    shortName: "Instagram",
    monogram: "◎",
    tileClass: "bg-rose-500 text-white",
    title: "Instagram Downloader — Save Your Own Reels & Posts | ClipHarvest",
    description:
      "Check an Instagram Reel or post link safely and learn the authorised ways to download your own Instagram content. No login, no scraping, no private-account access.",
    h1: "Instagram Downloader",
    intro: [
      "Instagram is where many creators keep their best work — and their only copy of it. Reels shot in-app, carousels assembled on a phone, Stories that vanish in a day. ClipHarvest helps you verify an Instagram link and find the authorised way to keep a copy of content that is yours.",
      "Meta does not provide a public API that lets outside websites download Reel or post media files, and its oEmbed service now requires an approved app token. Rather than scrape pages or ask for your password — both unsafe and against Instagram's rules — ClipHarvest validates your link, explains exactly what is and is not possible, and walks you through Instagram's own download and data-export tools.",
    ],
    placeholder: "Paste an Instagram link, e.g. https://www.instagram.com/reel/…",
    features: [
      { title: "Reels, posts and IGTV links", text: "instagram.com/reel/, /p/ and /tv/ URLs are recognised and checked before anything else happens." },
      { title: "Zero credential risk", text: "No username, no password, no session cookies — the safest possible way to check a link." },
      { title: "Account archive guidance", text: "Step-by-step directions for Instagram's Download Your Information export, which includes your original media." },
      { title: "Direct-file support", text: "Have an MP4 or JPG link you host yourself? Paste it and download it straight away." },
    ],
    steps: [
      "In Instagram, open your Reel or post, tap the share icon, then Copy link.",
      "Paste the link above and confirm the content is yours or you have permission to save it.",
      "ClipHarvest validates the URL and identifies the content type.",
      "Use the authorised Instagram options shown to save your media, or paste a direct file link you control for an instant download.",
    ],
    officialSteps: [
      "For your own Reel: open it, tap the three-dot menu, and choose Download where Instagram offers it (availability depends on account type and audio rights).",
      "For everything at once: Settings → Accounts Centre → Your information and permissions → Download your information, then request your media archive.",
      "For Stories you posted: open Archive in your profile to re-save your own Story media before it expires from the archive window.",
    ],
    limits: [
      "Private accounts, Close Friends Stories and login-walled content are never accessed.",
      "Meta's oEmbed and media APIs require approved app review, so third-party file extraction from an Instagram page link is not offered.",
      "Download availability for Reels with licensed music is restricted by Instagram itself, even for the original creator.",
    ],
    faqs: [
      { question: "Can ClipHarvest download a Reel from a private account?", answer: "No. Private content stays private. ClipHarvest never logs in, never uses cookies, and cannot see anything Instagram does not show publicly." },
      { question: "Why is there no direct MP4 button for Instagram links?", answer: "Meta does not offer a public download API for third-party sites, and scraping Instagram pages violates its terms. The reliable, authorised route is Instagram's own download option and data export, which this page walks you through." },
      { question: "What is the best way to back up all my Instagram media?", answer: "Use Download Your Information in Accounts Centre. It delivers your photos, videos and Reels in an archive, which is more complete than saving posts one by one." },
      rightsFaq,
    ],
  },
  {
    slug: "facebook-video-downloader",
    platform: "facebook",
    name: "Facebook Video Downloader",
    shortName: "Facebook",
    monogram: "f",
    tileClass: "bg-blue-600 text-white",
    title: "Facebook Video Downloader — Save Your Own Videos | ClipHarvest",
    description:
      "Validate a Facebook video or Reel link and find the authorised ways to download videos you uploaded to Facebook. No login, no scraping, no private-group access.",
    h1: "Facebook Video Downloader",
    intro: [
      "Years of family videos, page content and live recordings often exist only on Facebook. If you uploaded a video, Meta gives you ways to get it back — they are just buried in settings menus. ClipHarvest checks your Facebook link first, confirms it points at a real Facebook video or Reel URL, and then shows the authorised download routes for your own uploads.",
      "Meta does not provide third-party websites with an API to fetch Facebook video files, and watch-page scraping breaks Facebook's terms. So this tool is honest about that boundary: link validation and clear guidance here, the actual file from Facebook's own tools, and instant downloads for direct video file links you control.",
    ],
    placeholder: "Paste a Facebook video link, e.g. https://www.facebook.com/watch/?v=…",
    features: [
      { title: "Watch, Reel and share links", text: "facebook.com/watch, /reel/, /videos/ and fb.watch short links are all recognised." },
      { title: "Page and profile guidance", text: "Separate directions for personal uploads and Page videos in Meta Business Suite." },
      { title: "Live video recovery", text: "How to download your past live broadcasts from your video library before they age out." },
      { title: "No login wall tricks", text: "Content that requires a Facebook login stays behind that login — we never ask for credentials." },
    ],
    steps: [
      "Open your video on Facebook, click Share, then Copy link (or copy the address bar URL).",
      "Paste it above and confirm you uploaded the video or have the owner's permission.",
      "ClipHarvest validates the link and identifies the Facebook content type.",
      "Follow the authorised Facebook options shown, or paste a direct MP4 link you control to download immediately.",
    ],
    officialSteps: [
      "Your own uploads: open your profile → Videos, open the video, click the three-dot menu and choose Download video where offered.",
      "Page content: Meta Business Suite → Content → Videos, select the video and use the download action in its options menu.",
      "Everything at once: Settings → Your Facebook information → Download your information, and include Videos in the archive request.",
    ],
    limits: [
      "Videos in private groups, friends-only posts and login-walled pages cannot be accessed.",
      "Meta offers no public API for third-party sites to fetch Facebook video files, so extraction from a watch link is not offered.",
      "Download quality from Facebook is the stored rendition, which may be lower than your original upload.",
    ],
    faqs: [
      { question: "Can I download a video from a private Facebook group?", answer: "Not through ClipHarvest. Private group content requires membership and a login, and we never ask for either. Ask the uploader for the file or for permission and a direct link." },
      { question: "How do I get the highest quality copy of my Facebook video?", answer: "Download from your own video library or request a data archive; both return Facebook's stored rendition. For future uploads, keep your original file — Facebook compresses everything it receives." },
      { question: "Does ClipHarvest work with fb.watch links?", answer: "Yes, fb.watch short links are recognised and validated. The file itself still comes from Facebook's authorised download options." },
      rightsFaq,
    ],
  },
  {
    slug: "pinterest-video-downloader",
    platform: "pinterest",
    name: "Pinterest Video Downloader",
    shortName: "Pinterest",
    monogram: "P",
    tileClass: "bg-red-600 text-white",
    title: "Pinterest Video Downloader — Save Your Own Pins | ClipHarvest",
    description:
      "Check a Pinterest Pin link and learn the authorised ways to save video Pins you created. No scraping, no login, no private-board access.",
    h1: "Pinterest Video Downloader",
    intro: [
      "Pinterest is a discovery engine, which means a video Pin you created can travel far beyond your own boards. Keeping your source files matters, and so does knowing which copy is actually yours. ClipHarvest validates your Pin link, confirms it is a genuine Pinterest URL, and shows the authorised ways to retrieve media you published.",
      "Pinterest's API is built for approved partners and does not give general websites a way to fetch Pin media files. Scraping Pin pages is against Pinterest's terms, so ClipHarvest does not do it. You get honest link checking, creator-focused guidance, and instant downloads for direct media file links you host yourself.",
    ],
    placeholder: "Paste a Pinterest link, e.g. https://www.pinterest.com/pin/…",
    features: [
      { title: "Pin and Idea Pin links", text: "pinterest.com/pin/ URLs and pin.it short links are recognised across regional Pinterest domains." },
      { title: "Creator-first guidance", text: "Directions for retrieving your own published Pins and requesting your Pinterest data." },
      { title: "Board privacy respected", text: "Secret boards and private content are never touched." },
      { title: "Direct-file support", text: "Paste an MP4 or image link you control and download it in one step." },
    ],
    steps: [
      "Open your Pin on Pinterest and copy the link from the share menu or address bar.",
      "Paste it above and confirm the Pin is yours or you have permission to save it.",
      "ClipHarvest validates the URL and confirms the Pinterest domain.",
      "Use the authorised options shown for your own Pins, or paste a direct file link you control.",
    ],
    officialSteps: [
      "Open your created Pin, use the three-dot menu, and choose Download image/video where Pinterest offers it for your own content.",
      "Request a copy of your Pinterest data from Settings → Privacy and data to retrieve account information.",
      "For campaign assets, download originals from your Pinterest business account's created Pins view.",
    ],
    limits: [
      "Secret boards, private Pins and login-walled content cannot be accessed.",
      "Pinterest provides no general public API for third-party Pin media downloads, so file extraction from a Pin link is not offered.",
      "A Pin often points to a third-party website; the media rights usually belong to that site's owner, not the pinner.",
    ],
    faqs: [
      { question: "Can I download any video Pin I find?", answer: "Only Pins you created or have permission to use. Most Pins belong to their original creators or the websites they link to, and saving them for reuse needs that owner's permission." },
      { question: "Why no direct download button for Pin links?", answer: "Pinterest does not offer a public download API for websites like this one, and scraping Pin pages violates its terms. ClipHarvest validates the link and shows Pinterest's own options for your content instead." },
      { question: "What about pin.it short links?", answer: "They are recognised and validated. You will still be directed to Pinterest's authorised save options for the file itself." },
      rightsFaq,
    ],
  },
  {
    slug: "reddit-video-downloader",
    platform: "reddit",
    name: "Reddit Video Downloader",
    shortName: "Reddit",
    monogram: "◉",
    tileClass: "bg-orange-600 text-white",
    title: "Reddit Video Downloader — Save Your Own Posts | ClipHarvest",
    description:
      "Validate a Reddit post link, read public metadata through Reddit's official oEmbed endpoint, and find authorised ways to keep videos you posted.",
    h1: "Reddit Video Downloader",
    intro: [
      "Reddit hosts video natively, which means a clip you posted to a subreddit may exist nowhere else. ClipHarvest checks your Reddit link, confirms it points at a real post, and reads the public title and author through Reddit's official oEmbed endpoint so you know you have the right thread before saving anything.",
      "Reddit's API terms do not permit general websites to redistribute hosted video files, and its hosted videos separate audio and video streams in ways that make unofficial extraction unreliable. ClipHarvest stays on the right side of that line: official metadata here, authorised save options for your own posts, and instant downloads for direct media links you control.",
    ],
    placeholder: "Paste a Reddit link, e.g. https://www.reddit.com/r/…/comments/…",
    features: [
      { title: "Official oEmbed metadata", text: "Post title and author come from Reddit's own oEmbed endpoint — no scraping of thread pages." },
      { title: "Old and new Reddit links", text: "reddit.com, old.reddit.com, redd.it and v.redd.it links are all recognised." },
      { title: "Your posts, your archive", text: "Guidance for downloading your own submissions and requesting your Reddit data export." },
      { title: "NSFW and private respected", text: "Age-gated, quarantined and private subreddit content is never accessed." },
    ],
    steps: [
      "Open your Reddit post and copy its link from the Share menu.",
      "Paste it above and confirm the post is yours or you have the poster's permission.",
      "ClipHarvest validates the link and shows the public title and author from Reddit's oEmbed service.",
      "Follow the authorised options shown, or paste a direct media file link you control to download it now.",
    ],
    officialSteps: [
      "Open your own post in the Reddit app and use the download option in the share sheet where Reddit offers it.",
      "Request your data export at reddit.com/settings/data-request to receive your posts and account data.",
      "For originals, keep the file you uploaded — Reddit transcodes hosted video, so the stored copy may differ from your source.",
    ],
    limits: [
      "Private, quarantined and age-gated subreddit content cannot be accessed without an account, and ClipHarvest never asks for one.",
      "Reddit's API terms do not allow third-party sites to redistribute hosted video, so file extraction from a post link is not offered.",
      "Crossposts and embedded external videos belong to their original hosts and creators.",
    ],
    faqs: [
      { question: "Why do some Reddit video downloads have no sound?", answer: "Reddit stores video and audio as separate streams. Unofficial tools often grab only the video stream. Using Reddit's own save option or your original upload avoids the silent-video problem entirely." },
      { question: "Can ClipHarvest read a post from a private subreddit?", answer: "No. Private and quarantined communities require membership. ClipHarvest only reads public metadata through Reddit's official oEmbed endpoint." },
      { question: "What does the metadata check actually do?", answer: "It asks Reddit's oEmbed service for the post's public title, author and thumbnail. That confirms your link is valid and points at the post you intended, without scraping the thread." },
      rightsFaq,
    ],
  },
  {
    slug: "twitter-video-downloader",
    platform: "x",
    name: "X (Twitter) Video Downloader",
    shortName: "X / Twitter",
    monogram: "𝕏",
    tileClass: "bg-black text-white",
    title: "X / Twitter Video Downloader — Save Your Own Posts | ClipHarvest",
    description:
      "Validate an X (Twitter) post link, read public metadata via the official oEmbed endpoint, and find authorised ways to download videos you posted.",
    h1: "X (Twitter) Video Downloader",
    intro: [
      "A video you posted to X can become the canonical copy — quoted, embedded and referenced long after the original file is lost. ClipHarvest validates your x.com or twitter.com link and reads the public post metadata through the official oEmbed endpoint, so you can confirm the post before deciding how to archive it.",
      "X's API is paid for media access and its terms do not permit third-party sites to redistribute post videos. ClipHarvest therefore does not scrape timelines or extract files from post links. It gives you verified link checking, official metadata, the authorised routes to your own media archive, and instant downloads for direct file links you control.",
    ],
    placeholder: "Paste an X post link, e.g. https://x.com/you/status/…",
    features: [
      { title: "x.com and twitter.com", text: "Both domains, plus mobile links, are recognised and normalised for validation." },
      { title: "Official oEmbed metadata", text: "Author and post text come from the platform's own oEmbed service, not page scraping." },
      { title: "Archive guidance", text: "How to request your full X data archive, which includes your uploaded media." },
      { title: "Protected accounts respected", text: "Protected posts and login-walled content are never accessed." },
    ],
    steps: [
      "Open your post on X, tap Share, then Copy link.",
      "Paste it above and confirm the post is yours or you have the author's permission.",
      "ClipHarvest validates the link and shows the public author metadata.",
      "Use the authorised archive options shown, or paste a direct media file link you control.",
    ],
    officialSteps: [
      "Request your archive: Settings → Your account → Download an archive of your data. It includes your uploaded photos and videos.",
      "For a single post you own, open it in the X app and check the share sheet for a save option where X offers one.",
      "Keep originals before posting — X compresses video, so the archive copy is not your source file.",
    ],
    limits: [
      "Protected accounts, login-walled posts and deleted content cannot be accessed.",
      "X provides no free public API for third-party video downloads, so extraction from a post link is not offered.",
      "GIFs on X are stored as silent MP4s; the archive returns them in that form.",
    ],
    faqs: [
      { question: "Can ClipHarvest download videos from protected accounts?", answer: "No. Protected posts are only visible to approved followers, and ClipHarvest never logs in or uses anyone's credentials." },
      { question: "What is the most complete way to back up my X media?", answer: "The official data archive. It contains your posts and uploaded media together, which is far more reliable than saving posts individually." },
      { question: "Do twitter.com links still work here?", answer: "Yes. Legacy twitter.com status links are recognised alongside x.com links." },
      rightsFaq,
    ],
  },
  {
    slug: "youtube-tools",
    platform: "youtube",
    name: "YouTube Tools",
    shortName: "YouTube",
    monogram: "▶",
    tileClass: "bg-red-600 text-white",
    title: "YouTube Tools — Manage & Download Your Own Videos | ClipHarvest",
    description:
      "Permitted YouTube tools only: validate a video link, read public metadata via YouTube's official oEmbed endpoint, and download your own uploads through YouTube Studio.",
    h1: "YouTube Tools",
    intro: [
      "YouTube's Terms of Service are explicit: downloading videos is only allowed where YouTube itself provides a download button or feature, or with the rights holder's permission through authorised means. ClipHarvest respects that line completely. This page offers the permitted tools — link validation and public metadata through YouTube's official oEmbed endpoint — plus clear guidance for downloading your own uploads from YouTube Studio.",
      "If you are a creator, Studio lets you download an MP4 of each of your videos, and Google Takeout can export your whole channel. If the video is not yours, the authorised options are YouTube Premium offline downloads inside the app, the Save to Watch Later playlist, or asking the creator for the file.",
    ],
    placeholder: "Paste a YouTube link, e.g. https://www.youtube.com/watch?v=…",
    features: [
      { title: "Official oEmbed metadata", text: "Title, channel and thumbnail from YouTube's own oEmbed endpoint — the integration YouTube provides for this purpose." },
      { title: "Shorts and youtu.be links", text: "watch, shorts, live, embed and youtu.be URLs are all recognised." },
      { title: "Creator download guidance", text: "Exact YouTube Studio and Google Takeout steps for retrieving your own uploads." },
      { title: "No ToS-violating extraction", text: "No stream ripping, no cipher bypassing, no audio extraction from other people's videos." },
    ],
    steps: [
      "Copy the link to your video from YouTube or YouTube Studio.",
      "Paste it above and confirm you are the channel owner or have the owner's permission.",
      "ClipHarvest validates the link and shows the public title and channel from YouTube's oEmbed service.",
      "Download your upload from YouTube Studio using the steps shown, or paste a direct media file link you control.",
    ],
    officialSteps: [
      "YouTube Studio → Content → open the video's three-dot menu → Download (MP4 of your upload; limited number per day).",
      "Google Takeout → select YouTube → export your channel's videos and metadata in bulk.",
      "For other creators' videos: use YouTube Premium's in-app offline download, or ask the creator for permission and a file.",
    ],
    limits: [
      "Downloading other people's YouTube videos through third-party tools violates YouTube's Terms of Service, so it is not offered here.",
      "Private and unlisted videos you do not own cannot be accessed; oEmbed only returns public metadata.",
      "Studio downloads are capped per day and return a processed MP4, not your original upload file.",
    ],
    faqs: [
      { question: "Why doesn't ClipHarvest offer a YouTube MP4/MP3 converter?", answer: "Because YouTube's Terms of Service prohibit downloading content except through features YouTube provides. A converter would put your channel and this site at risk. Creators can download their own uploads in Studio; viewers can use Premium offline mode." },
      { question: "Can I download my own Shorts?", answer: "Yes — your Shorts appear in YouTube Studio's Content list like regular videos, and the same Download option applies. Google Takeout also includes them." },
      { question: "What does the metadata check show?", answer: "The public title, channel name and thumbnail from YouTube's official oEmbed endpoint. It confirms your link is valid without touching the video streams." },
      rightsFaq,
    ],
  },
  {
    slug: "video-downloader",
    platform: "direct",
    name: "Video Downloader",
    shortName: "Video",
    monogram: "⬇",
    tileClass: "bg-emerald-600 text-white",
    title: "Video Downloader — Download Direct Video File Links | ClipHarvest",
    description:
      "Paste a direct MP4, WebM or MOV link you own or are authorised to save, and download it instantly. Secure URL validation, no server-side fetching, no tracking.",
    h1: "Video Downloader",
    intro: [
      "Sometimes the file is already a file: an MP4 on your own server, a WebM from your CDN, a MOV a collaborator shared as a direct link. ClipHarvest's video downloader validates that link — HTTPS only, no embedded credentials, no private-network addresses — and hands you a clean download button that fetches the file straight from its source.",
      "Because the download goes directly from the file's host to your browser, nothing is proxied, stored or re-encoded here. That keeps the tool fast, private and honest: it works with direct media links you control, and for social platform page links it routes you to the platform-specific guidance instead of pretending to extract files it has no right to fetch.",
    ],
    placeholder: "Paste a direct video file link, e.g. https://example.com/my-video.mp4",
    features: [
      { title: "MP4, WebM, MOV and more", text: "Common web video formats are recognised by file extension and served as-is." },
      { title: "No proxy, no storage", text: "Your browser downloads from the original host. ClipHarvest never sees or stores the file." },
      { title: "SSRF-safe validation", text: "Private IP ranges, localhost, credentials-in-URL and non-HTTPS links are rejected before anything happens." },
      { title: "Original quality", text: "No re-encoding or compression — you get the exact file the link points to." },
    ],
    steps: [
      "Copy the direct link to the video file (it should end in .mp4, .webm, .mov or similar).",
      "Paste it above and confirm you own the file or have permission to download it.",
      "ClipHarvest validates the URL for safety and format.",
      "Click the download button to save the file directly from its host.",
    ],
    officialSteps: [
      "If the link came from a social platform page rather than a file host, use that platform's page on ClipHarvest for authorised options.",
      "If a collaborator sent a cloud-drive link, use that service's own download button so permissions stay intact.",
    ],
    limits: [
      "Only direct file links work here — web page URLs are routed to platform guidance instead.",
      "Links behind a login, paywall or expiring signature may fail at the host; ClipHarvest cannot bypass access controls.",
      "Very large files depend on the host's speed and your connection; there is no resume support in the browser download.",
    ],
    faqs: [
      { question: "What counts as a direct video link?", answer: "A URL that points straight at a media file, usually ending in .mp4, .webm, .mov, .m4v or .mkv. A link to a watch page is not a direct file link, even if a video plays on that page." },
      { question: "Does ClipHarvest store my video?", answer: "No. The file travels from its host directly to your browser. ClipHarvest only validates the URL and renders the download button." },
      { question: "Why was my link rejected?", answer: "Common reasons: it is not HTTPS, it contains embedded credentials, it points at a private or local network address, or it is a page link rather than a file link. The error message explains which check failed." },
      rightsFaq,
    ],
  },
  {
    slug: "audio-downloader",
    platform: "direct",
    name: "Audio Downloader",
    shortName: "Audio",
    monogram: "♫",
    tileClass: "bg-teal-600 text-white",
    title: "Audio Downloader — Download Direct Audio File Links | ClipHarvest",
    description:
      "Paste a direct MP3, M4A, WAV or OGG link you own or are licensed to save, and download it instantly. Rights-first, secure validation, no extraction from streaming platforms.",
    h1: "Audio Downloader",
    intro: [
      "Podcast episodes you produced, voice notes you recorded, royalty-free tracks you licensed, stems a collaborator hosted for you — when audio already exists as a file, saving it should take seconds. ClipHarvest validates your direct audio link and gives you a download button that pulls the file straight from its host, untouched.",
      "What this tool does not do is extract audio from YouTube, TikTok or streaming services. Converting someone else's video or stream into an MP3 is exactly the kind of use those platforms prohibit, and music rights are separate from video rights. For your own uploads, each platform page here explains the authorised way to retrieve your content.",
    ],
    placeholder: "Paste a direct audio file link, e.g. https://example.com/episode.mp3",
    features: [
      { title: "MP3, M4A, WAV, OGG, FLAC", text: "Standard audio formats are recognised and downloaded byte-for-byte." },
      { title: "Licensed-content friendly", text: "Built for podcasters, musicians and producers moving their own files around." },
      { title: "No conversion, no loss", text: "The file is never transcoded, so quality and metadata stay exactly as hosted." },
      { title: "Private by design", text: "Downloads go host-to-browser. ClipHarvest does not proxy, log or store your audio." },
    ],
    steps: [
      "Copy the direct link to the audio file (ending in .mp3, .m4a, .wav, .ogg or .flac).",
      "Paste it above and confirm you own the recording or hold a licence to download it.",
      "ClipHarvest validates the URL for safety and format.",
      "Click download to save the file directly from its host.",
    ],
    officialSteps: [
      "For audio inside your own social videos, retrieve the original upload via that platform's authorised tools, then extract audio from your own file locally.",
      "For licensed stock audio, download from the licensing service so your licence record stays attached to the purchase.",
    ],
    limits: [
      "No audio extraction from YouTube, TikTok, Instagram or streaming services — those uses are prohibited by the platforms.",
      "Only direct file links are supported; podcast page URLs and player embeds are not file links.",
      "A licence to listen is not always a licence to download or redistribute — check your licence terms.",
    ],
    faqs: [
      { question: "Can I turn a YouTube video into an MP3 here?", answer: "No. Extracting audio from YouTube videos violates YouTube's Terms of Service. If it is your own video, download it from YouTube Studio and extract the audio from your own file." },
      { question: "Which audio formats are supported?", answer: "MP3, M4A, AAC, WAV, OGG, OPUS and FLAC direct links. The file is delivered exactly as hosted, with no conversion." },
      { question: "Is my download private?", answer: "Yes. ClipHarvest validates the URL and your browser fetches the file from its host. Nothing is proxied or stored on our side." },
      rightsFaq,
    ],
  },
];

export const GUIDES: Guide[] = [
  {
    slug: "how-to-download-your-tiktok-videos",
    title: "How to Download Your Own TikTok Videos (2026 Guide) | ClipHarvest",
    description: "Step-by-step: save your own TikTok videos from the app, from desktop, and through a full data archive request — plus how to keep originals safe.",
    h1: "How to download your own TikTok videos",
    intro: "If you created it, you should keep a copy. Here are the three authorised ways to get your TikTok videos back, from a single save to a complete archive.",
    toolSlug: "tiktok-downloader",
    sections: [
      { heading: "Save one video in the app", body: ["Open your profile, tap the video, then Share → Save video. TikTok only shows this when downloads are enabled for that post, so check Settings → Privacy → Downloads if the option is missing on your own content.", "The saved copy includes TikTok's watermark and the audio as posted. If you need a clean master, keep the file you originally exported from your editor — that is always higher quality than any platform copy."] },
      { heading: "Download from desktop", body: ["Log in at tiktok.com, open your profile and the video, and look for the download option in the video's menu. Availability varies by region and account type, and business accounts sometimes see different options than personal ones."] },
      { heading: "Request your full archive", body: ["Settings → Privacy → Download your data lets you request an archive of your account data, including your posted videos. TikTok prepares the file and notifies you when it is ready; the download link expires, so save it promptly and store a second copy somewhere separate."] },
      { heading: "Keep originals from now on", body: ["Export a master before uploading, name files with the date and hook, and back up to two places. Platform copies are compressed and can disappear with an account issue — your archive is your insurance."] },
    ],
    faqs: [
      { question: "Why is Save video missing on my own TikTok?", answer: "Downloads may be disabled in your privacy settings, or the audio licence may restrict saving. Check Settings → Privacy → Downloads, and remember some licensed sounds block downloads even for the creator." },
      { question: "Can I download a TikTok without the watermark?", answer: "TikTok does not offer a watermark-free download of posted videos. The clean copy is your original export, which is why keeping masters matters." },
    ],
  },
  {
    slug: "how-to-download-your-instagram-reels",
    title: "How to Download Your Own Instagram Reels & Posts | ClipHarvest",
    description: "Authorised ways to save your own Instagram Reels and posts: in-app download, Accounts Centre data export, and Story archive tips.",
    h1: "How to download your own Instagram Reels",
    intro: "Instagram keeps your Reels, but it should not be the only place they exist. These are the authorised routes to your own media.",
    toolSlug: "instagram-downloader",
    sections: [
      { heading: "Download a Reel in the app", body: ["Open your Reel, tap the three-dot menu and choose Download where Instagram offers it. Availability depends on your account type, region and whether the Reel uses licensed music — Reels with commercial audio often cannot be downloaded even by their creator."] },
      { heading: "Export everything with Download Your Information", body: ["Go to Settings → Accounts Centre → Your information and permissions → Download your information. Request your media and Instagram will prepare an archive containing your photos, videos and Reels. This is the most complete backup and the one we recommend scheduling every few months."] },
      { heading: "Rescue Stories from the archive", body: ["Stories you posted live in your Archive (profile → menu → Archive). From there you can re-save your own Story media. Archive retention is generous but not a substitute for keeping originals of anything important."] },
      { heading: "Protect future posts", body: ["Save a copy to your camera roll before posting, especially for Reels edited inside Instagram. In-app edits, text and effects are baked into the posted version only — your pre-post export is the flexible master."] },
    ],
    faqs: [
      { question: "Why can't I download my own Reel with music?", answer: "Licensed audio restricts downloads. Instagram blocks the download option for many Reels using commercial music, even for the original creator." },
      { question: "Does the data export include Reels at full quality?", answer: "It includes the media as stored by Instagram, which is compressed compared with your original upload. Keep your own masters for true full quality." },
    ],
  },
  {
    slug: "how-to-download-your-facebook-videos",
    title: "How to Download Your Own Facebook Videos | ClipHarvest",
    description: "Save videos you uploaded to Facebook: profile video library, Page videos in Business Suite, live replays, and full data archive.",
    h1: "How to download your own Facebook videos",
    intro: "Old uploads, Page content and live broadcasts can all be retrieved from Facebook through its own tools. Here is where each option lives.",
    toolSlug: "facebook-video-downloader",
    sections: [
      { heading: "From your profile video library", body: ["Open your profile → Videos, choose the video, open its three-dot menu and select Download video where offered. This returns Facebook's stored rendition of your upload."] },
      { heading: "Page videos in Meta Business Suite", body: ["If the video belongs to a Page you manage, open Meta Business Suite → Content → Videos, select the video and use the download action in its options. You need appropriate Page permissions, which keeps other people's content protected."] },
      { heading: "Past live broadcasts", body: ["Your completed lives appear in your video library as replays. Download the ones you want to keep — retention policies change, and a local copy is the only guarantee."] },
      { heading: "Full archive", body: ["Settings → Your Facebook information → Download your information lets you request an archive including your videos. Choose a date range and media quality, then download the prepared file before its link expires."] },
    ],
    faqs: [
      { question: "Can I download a video someone else posted to my timeline?", answer: "Only with that person's permission. The download options in your library are for your own uploads; other people's videos remain theirs." },
      { question: "Why is the downloaded quality lower than my upload?", answer: "Facebook transcodes every upload. The stored rendition you download back is compressed, so always keep your original file." },
    ],
  },
  {
    slug: "how-to-download-your-youtube-videos",
    title: "How to Download Your Own YouTube Videos Legally | ClipHarvest",
    description: "The permitted ways to download YouTube videos: YouTube Studio for creators, Google Takeout for channels, and Premium offline for viewers.",
    h1: "How to download your own YouTube videos",
    intro: "YouTube's terms allow downloading only through features YouTube provides. Fortunately, creators get good ones — here is how to use them.",
    toolSlug: "youtube-tools",
    sections: [
      { heading: "YouTube Studio (single videos)", body: ["Open YouTube Studio → Content, find the video, open its three-dot menu and choose Download. You receive an MP4 of your upload. There is a daily limit, so prioritise the videos you most need."] },
      { heading: "Google Takeout (whole channel)", body: ["Google Takeout can export your YouTube channel's videos and metadata in bulk. It is the right tool for a full backup or a channel migration, and it keeps your data under your control."] },
      { heading: "Watching other creators offline", body: ["For videos that are not yours, YouTube Premium's in-app download is the authorised offline option. Third-party converters violate YouTube's Terms of Service and can put your account at risk."] },
      { heading: "Keep your masters", body: ["Studio returns a processed MP4, not your original upload. Archive your edit project and master export before publishing so you never depend on a platform copy."] },
    ],
    faqs: [
      { question: "Is it legal to download YouTube videos with a converter?", answer: "YouTube's Terms of Service prohibit downloading except through features YouTube provides or with the rights holder's permission via authorised means. Converters breach those terms." },
      { question: "Can I download my own Shorts?", answer: "Yes. Shorts appear in Studio's Content list and support the same Download option, and Takeout includes them too." },
    ],
  },
  {
    slug: "how-to-save-your-reddit-posts",
    title: "How to Save & Download Your Own Reddit Posts | ClipHarvest",
    description: "Retrieve videos and posts you published on Reddit: in-app save options, data export requests, and why hosted video loses audio in unofficial tools.",
    h1: "How to save your own Reddit posts",
    intro: "Reddit-hosted video can be the only copy of a clip you posted. Here is how to retrieve your own submissions through authorised routes.",
    toolSlug: "reddit-video-downloader",
    sections: [
      { heading: "Save from the app", body: ["Open your own post in the Reddit app and check the share sheet for a download option where Reddit offers it. This returns the hosted video with its audio track intact."] },
      { heading: "Request your data export", body: ["Reddit lets you request a copy of your account data, including your posts, from your account settings. It is designed for portability and gives you a record independent of any single subreddit."] },
      { heading: "Why unofficial downloads are silent", body: ["Reddit stores video and audio as separate streams. Tools that grab only the video stream produce silent files — a common complaint. Authorised saves and your original upload avoid the problem."] },
      { heading: "Keep the source", body: ["Reddit transcodes hosted video. If a clip matters, archive the file you uploaded rather than relying on the hosted rendition."] },
    ],
    faqs: [
      { question: "Can I download videos from private subreddits?", answer: "Only through your own account access and with the poster's permission. ClipHarvest never accesses private communities." },
      { question: "Does the data export include hosted video files?", answer: "It includes your posts and account data; media availability in exports can vary, so also keep your original uploads." },
    ],
  },
  {
    slug: "how-to-archive-your-x-posts",
    title: "How to Archive & Download Your X (Twitter) Media | ClipHarvest",
    description: "Back up your X posts and uploaded videos with the official data archive, and understand what third-party downloaders can and cannot do.",
    h1: "How to archive your X posts and media",
    intro: "Your X archive is the complete, authorised backup of your posts and uploaded media. Here is how to request and use it.",
    toolSlug: "twitter-video-downloader",
    sections: [
      { heading: "Request your archive", body: ["Settings → Your account → Download an archive of your data. X prepares a file containing your posts and uploaded media and notifies you when it is ready. Download it promptly — the link expires."] },
      { heading: "What the archive contains", body: ["Your posts, uploaded photos and videos, and account data in a browsable package. GIFs you posted are stored as silent MP4 files, which is how they appear in the archive."] },
      { heading: "Single-post saves", body: ["Check the share sheet in the X app for save options on your own posts where X offers them. For anything important, the archive remains the reliable route."] },
      { heading: "Protected accounts", body: ["Protected posts are visible only to approved followers. No third-party tool can — or should — access them, and ClipHarvest never asks for your login."] },
    ],
    faqs: [
      { question: "How long does the X archive take?", answer: "Preparation time varies with account size. X notifies you in-app and by email when the archive is ready to download." },
      { question: "Can I download someone else's X video?", answer: "Only with the author's permission. Ask them for the file, or use X's bookmark feature to keep a reference inside the platform." },
    ],
  },
  {
    slug: "direct-media-links-explained",
    title: "Direct Media Links Explained: MP4, MP3 & Safe Downloading | ClipHarvest",
    description: "What a direct media link is, how to recognise one, why HTTPS and URL validation matter, and how to download your own files safely.",
    h1: "Direct media links, explained",
    intro: "A direct link points at a file, not a page. Understanding the difference makes downloading your own media faster and much safer.",
    toolSlug: "video-downloader",
    sections: [
      { heading: "File links vs page links", body: ["A direct media link ends in a file extension — .mp4, .webm, .mp3, .m4a — and opening it plays or downloads the file itself. A page link opens a web page that contains a player. ClipHarvest's video and audio tools work with file links you own or are licensed to save."] },
      { heading: "Why validation matters", body: ["ClipHarvest checks that links use HTTPS, contain no embedded credentials, and do not point at private or local network addresses. Those checks block a class of attacks called SSRF and stop accidental credential leaks through crafted URLs."] },
      { heading: "Where direct links come from", body: ["Your own website or CDN, a podcast host's episode file, a collaborator's file server, or a stock library you licensed from. If a service gave you a download button instead, use it — that keeps permissions and licence records intact."] },
      { heading: "Downloading safely", body: ["Only download files from hosts you trust, keep your browser updated, and be wary of links that redirect through unfamiliar domains. A legitimate direct link goes straight to the file."] },
    ],
    faqs: [
      { question: "How do I know if my link is a direct file link?", answer: "Check the end of the URL for a media extension like .mp4 or .mp3, and open it in a private window: a direct link plays or downloads the file without showing a web page." },
      { question: "Why does ClipHarvest reject some links?", answer: "Non-HTTPS links, URLs with embedded passwords, and private-network addresses are rejected for safety. Page links are routed to platform guidance instead." },
    ],
  },
];

export const LEGAL_PAGES: LegalPage[] = [
  {
    slug: "about-us",
    title: "About ClipHarvest — Rights-First Download Tools",
    description: "ClipHarvest helps creators save media they own or are authorised to keep, using official platform integrations and honest guidance instead of scraping.",
    h1: "About ClipHarvest",
    intro: "ClipHarvest is a small, independent tool built on a simple idea: creators should be able to keep copies of their own work, and download tools should be honest about what they can and cannot do.",
    sections: [
      { heading: "What we do", body: ["ClipHarvest validates social media links, reads public metadata through official platform endpoints such as oEmbed where platforms provide them, and shows the authorised ways to download your own content. For direct media file links you control — an MP4 on your server, an MP3 from your podcast host — we provide an instant, private download that goes straight from the host to your browser."] },
      { heading: "What we do not do", body: ["We do not scrape platforms, bypass logins or DRM, access private content, strip watermarks, or extract files through unofficial methods. When a platform offers no lawful third-party download route, we say so plainly and point you to the platform's own tools instead of pretending otherwise."] },
      { heading: "How the site is funded", body: ["ClipHarvest is free to use and supported by advertising. Ad slots are clearly separated from tool controls, and we never use fake download buttons or deceptive ad placements."] },
      { heading: "Contact", body: ["Questions, corrections and rights concerns are welcome via the Contact page. Copyright owners can use the DMCA / Copyright Policy page for takedown guidance."] },
    ],
  },
  {
    slug: "contact-us",
    title: "Contact ClipHarvest",
    description: "Contact ClipHarvest for support, corrections, privacy questions or copyright concerns. We read every message and reply by email.",
    h1: "Contact us",
    intro: "We read every message. For the fastest answer, include the page you were using and the type of link you pasted (never send passwords — we will never ask for them).",
    sections: [
      { heading: "Email", body: ["Use the contact form below or email us directly. Support, corrections and general questions are handled by email."] },
      { heading: "Copyright concerns", body: ["If you believe content accessible through ClipHarvest infringes your rights, please follow the notice format on our DMCA / Copyright Policy page so we can act quickly."] },
      { heading: "Privacy questions", body: ["Questions about data handling are answered in our Privacy Policy. ClipHarvest does not require accounts and does not store the media you download."] },
    ],
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy | ClipHarvest",
    description: "How ClipHarvest handles data: no accounts, no stored downloads, minimal logs, advertising cookies explained, and your rights.",
    h1: "Privacy Policy",
    intro: "Last updated: 4 December 2026. ClipHarvest is designed to collect as little data as possible. This policy explains what is processed, why, and the choices you have.",
    sections: [
      { heading: "What we process", body: ["When you paste a link, it is sent to our server only to validate the URL and, where a platform provides an official oEmbed endpoint, to request that post's public metadata (title, author, thumbnail). We do not store the links you submit or the files you download; direct-file downloads travel from the file's host straight to your browser.", "Our hosting provider (Cloudflare) processes standard technical data such as IP address, browser type and request timestamps to deliver and secure the site, and to enforce rate limits that prevent abuse."] },
      { heading: "Cookies and advertising", body: ["ClipHarvest itself does not require cookies to function. If advertising is enabled, Google AdSense and its partners may use cookies or similar technologies to serve and measure ads, including personalised ads where permitted. You can manage ad personalisation through Google's Ads Settings and your browser controls.", "Where required by law, a consent mechanism will be shown before non-essential cookies are used."] },
      { heading: "What we never collect", body: ["We never ask for social media passwords, session cookies or account credentials. We do not access private content. We do not sell personal data."] },
      { heading: "Your rights", body: ["Depending on your location, you may have rights to access, correct or delete personal data, and to object to certain processing. Contact us via the Contact page and we will respond within a reasonable timeframe.", "Because we do not maintain user accounts or store submitted links, there is usually no personal record for us to retrieve — but we will always check and confirm."] },
      { heading: "Changes", body: ["We may update this policy as the service evolves. Material changes will be reflected by the date at the top of this page."] },
    ],
  },
  {
    slug: "terms-of-service",
    title: "Terms of Service | ClipHarvest",
    description: "The rules for using ClipHarvest: download only content you own or are authorised to save, respect platform terms, and fair-use limits.",
    h1: "Terms of Service",
    intro: "Last updated: 4 December 2026. By using ClipHarvest you agree to these terms. If you do not agree, please do not use the service.",
    sections: [
      { heading: "Permitted use", body: ["ClipHarvest is provided to help you save media you created, own, or are otherwise authorised to download. You are responsible for ensuring you have the necessary rights for anything you save through or with the help of this site."] },
      { heading: "Prohibited use", body: ["You must not use ClipHarvest to infringe copyright, circumvent DRM or access controls, access private content, violate any platform's terms of service, or distribute downloaded content you do not have rights to. Automated abuse, scraping of this site, and attempts to probe or bypass its security controls are prohibited."] },
      { heading: "Availability and accuracy", body: ["The service is provided free and 'as is'. Platform integrations depend on third-party services that may change or become unavailable. We do not guarantee that any particular link can be downloaded, and guidance about platform features may become outdated as platforms change their products."] },
      { heading: "Liability", body: ["To the maximum extent permitted by law, ClipHarvest is not liable for losses arising from use of the service, including loss of data. Always keep your own backups of important media."] },
      { heading: "Changes", body: ["We may update these terms; continued use after changes are posted constitutes acceptance."] },
    ],
  },
  {
    slug: "dmca-copyright-policy",
    title: "DMCA / Copyright Policy | ClipHarvest",
    description: "How copyright owners can report infringement related to ClipHarvest, what a valid notice contains, and our repeat-infringer policy.",
    h1: "DMCA / Copyright Policy",
    intro: "ClipHarvest respects intellectual property rights. We do not host user media: direct-file downloads go from the file's host to the user's browser, and platform metadata comes from official endpoints. If you believe our service is being used to infringe your rights, tell us and we will act.",
    sections: [
      { heading: "Sending a notice", body: ["Email us via the Contact page with: (1) identification of the copyrighted work, (2) the specific URL(s) involved, (3) your contact details, (4) a statement that you have a good-faith belief the use is unauthorised, (5) a statement, under penalty of perjury, that the information is accurate and you are the owner or authorised to act for the owner, and (6) your physical or electronic signature."] },
      { heading: "What we do next", body: ["We review valid notices promptly. Where a link or integration is being used to infringe, we may block the URL pattern, disable the relevant feature, or take other appropriate action. Because we do not host the media itself, removing the source file remains with its host and platform."] },
      { heading: "Counter-notices", body: ["If you believe material was affected by mistake or misidentification, you may send a counter-notice with your contact details, identification of the material, a statement under penalty of perjury that you have a good-faith belief it was removed in error, and your consent to the jurisdiction of the appropriate court."] },
      { heading: "Repeat infringers", body: ["We may restrict access to the service for users who repeatedly infringe or attempt to misuse ClipHarvest in violation of our Terms of Service."] },
    ],
  },
  {
    slug: "disclaimer",
    title: "Disclaimer | ClipHarvest",
    description: "ClipHarvest is an independent tool, not affiliated with TikTok, Instagram, Facebook, Pinterest, Reddit, X or YouTube. Read our disclaimer.",
    h1: "Disclaimer",
    intro: "ClipHarvest is an independent service. It is not affiliated with, endorsed by, or sponsored by TikTok, Meta (Facebook/Instagram), Pinterest, Reddit, X Corp., or Google (YouTube). All platform names and trademarks belong to their respective owners and are used here only to describe compatibility and guidance.",
    sections: [
      { heading: "No guarantee of downloads", body: ["Whether a file can be saved depends on the platform, the content's rights and settings, and third-party services outside our control. We do not guarantee that any particular link will produce a download."] },
      { heading: "Your responsibility", body: ["You are responsible for ensuring you have the right to download and use any content you save. Platform features and policies change; verify current rules on the platform itself before relying on guidance here."] },
      { heading: "External links", body: ["Links to third-party sites are provided for convenience. We are not responsible for their content, availability or practices."] },
    ],
  },
];

export function toolBySlug(slug: string): ToolPage | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
export function legalBySlug(slug: string): LegalPage | undefined {
  return LEGAL_PAGES.find((p) => p.slug === slug);
}
