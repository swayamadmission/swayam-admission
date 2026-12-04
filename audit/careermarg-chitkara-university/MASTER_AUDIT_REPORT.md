# Competitor College Detail Page Audit: CareerMarg (Chitkara University)

- **Target URL:** https://www.careermarg.com/college/chitkara-university
- **Page Title:** `Chitkara University 2025: Courses, Fees, Admission, Placements, Results, Scholarships`
- **Audit Date:** 2026-12-05
- **Primary Tool:** Microsoft `playwright-cli` v0.1.25 (headed Chromium mode across Desktop `1440×900`, Tablet `768×1024`, and Mobile `390×844`)
- **Benchmarking Purpose:** Reference architecture and competitive intelligence for **Swayam Admission**'s College Detail Page

---

## Numerical Summary Dashboard

| Metric | Actual Count | Verification & Scope Notes |
|---|---:|---|
| **Total Major Modules** | **21** | Matches all 21 rows in [MODULE_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/MODULE_INVENTORY.csv) (top strip to global overlays). |
| **Total Unique Component Types** | **32** | Distinct `Component Type` classifications in [COMPONENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/COMPONENT_INVENTORY.csv). |
| **Total Component Instances** | **165** | Exact sum of `Component Count` across all 57 component entries in [COMPONENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/COMPONENT_INVENTORY.csv). |
| **Total Interactive Components** | **118** | Component instances supporting click, hover, scroll-jump, accordion, form input, media playback, or modal triggers. |
| **Total Content Categories** | **14** | Distinct categories in [CONTENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/CONTENT_INVENTORY.csv). |
| **Total Content Fields** | **36** | Individual audited college/consultancy information fields in [CONTENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/CONTENT_INVENTORY.csv). |
| **Total Data Tables** | **1** | 4×3 Prominent Recruiters table in Placement Details (0 fee tables, 0 cutoff tables). |
| **Total Information Cards** | **41** | 6 Highlight cards + 17 Course cards + 13 Facility cards + 3 Student Review cards + 2 Related College cards. |
| **Total Tabs** | **0** | Sub-navigation uses `#` anchor jump links rather than interactive tab panels. |
| **Total Accordions** | **9** | 3 FAQ accordions + 4 responsive footer link accordions (mobile) + 2 mobile offcanvas drawer accordions. |
| **Total CTA Buttons** | **46** | Primary/secondary CTA buttons & action links across the visible page (see component breakdown; excludes hidden modal/drawer buttons and mobile bottom bar). |
| **Total Images** | **78** | 78 `<img>` nodes in DOM (60 visible at `1440×900`; 0 broken; 5 missing `alt` attributes). |
| **Total Internal Links** | **180** | `<a>` elements resolving to `careermarg.com` or `predictor.careermarg.com` across 76 unique internal URLs (excludes 20 `#` anchors/triggers and 5 `tel:` links). |
| **Total External Links** | **10** | `wa.me` (2), `chitkara.edu.in` (3), `chitkarauniversity.edu.in` (1), `dmca.com` (1), `facebook.com` (1), `linkedin.com` (1), `twitter.com` (1). |
| **Total FAQs** | **3** | Verified in `#accordionFlushExample` and `FAQPage` JSON-LD. |

---

## 1. Website Overview

**CareerMarg** (`https://www.careermarg.com`) is an India-based education consultancy and admission portal (headquartered in Patna, Bihar, per the global footer) with heavy focus on medical/MBBS admissions (domestic & abroad) alongside multi-stream private university listings such as Chitkara University.

On `https://www.careermarg.com/college/chitkara-university`, the page serves a dual role:
1. **SEO Informational Hub:** Presents basic institutional highlights, overview narrative, course-fee summary cards, facilities, placements prose, FAQs, and student reviews.
2. **Aggressive Lead-Generation Funnel:** Embeds lead-capture triggers throughout every scroll zone—top utility bar (`Apply Now`), course cards (`Apply Now` on every card), fees box (`Apply Online` / `Enquire Now`), mid-page orange consultancy banner (`CALL NOW` / `CALLBACK REQUEST`), sticky right sidebar (`Enquire Now` + two ad banners), pre-footer phone capture bar (`Get a Call Back From Our Experts`), a 30-second timed auto-popup modal (`#enFormModal`), and a fixed mobile bottom action bar (`Enquiry`, `Call Now`, `WhatsApp`).

---

## 2. Page Structure

At `1440×900` desktop resolution (`scrollHeight: 7713px`), the page follows a **Bootstrap 5.3 two-column editorial + sticky-rail layout** framed by global chrome:

1. **Global Top Chrome (`y: 0–111px`):**
   - `MOD-01` Top Utility Bar (`y: 0–31px`)
   - `MOD-02` Sticky Primary Header & Mega-Menu (`y: 31–111px`, `position: sticky`)
2. **Full-Width College Hero & Anchor Strip (`y: 111–510px`):**
   - `MOD-03` Hero Banner with campus image, verified badge, logo, `H1`, 6 discipline pills, location, and 4/5 star rating (`y: 111–444px`)
   - `MOD-04` Horizontal 11-link Section Anchor Bar (`y: 444–510px`)
3. **Two-Column Body (`section.d_section.silver_bg`, `y: 549–6885px`):**
   - **Left Main Content Column (`col-md-12 col-lg-9`, width `~966px`):** Stacks 12 vertical modules (`MOD-05` Highlights -> `MOD-06` Overview -> `MOD-07` Courses Offered -> [empty `.d_box` defect] -> `MOD-08` Fees Structure -> `MOD-09` Related Tags -> `MOD-10` Admission Consultancy CTA Banner -> `MOD-11` Facilities -> `MOD-12` Video -> `MOD-13` Placement Details -> `MOD-14` FAQs -> `MOD-15` Student Reviews -> `MOD-16` Questions & Answers).
   - **Right Sticky Sidebar (`col-lg-3` / `.top_fixed`, width `306px`, `position: sticky`):** `MOD-17` containing `Compare College`, `Enquire Now`, Ad Banner #1, `Other Colleges In The Same Group`, and Ad Banner #2.
4. **Full-Width Pre-Footer & Footer (`y: 6884–7712px`):**
   - `MOD-18` Expert Callback Phone Form (`#subscription`, `y: 6884–7010px`)
   - `MOD-19` Global Dark Footer (`y: 7010–7712px`)
5. **Responsive & Overlay Layers:**
   - `MOD-20` Mobile Sticky Bottom Action Bar (`.mobile_footer_menu`, active `<992px`)
   - `MOD-21` 4 Modal Dialogs (`#enFormModal` manual, `#enFormModal` 30s welcome popup, `#reviewModal`, `#commentModal`) + Mobile Offcanvas Drawer (`#offcanvasRight`).

Visual evidence: [00-desktop-full-page.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/00-desktop-full-page.png), [01-desktop-initial-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/01-desktop-initial-top.png).

---

## 3. Complete Module Inventory

All **21 major modules** verified on the live page are catalogued in [MODULE_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/MODULE_INVENTORY.csv). Key observations by page region:

- **Header & Hero (`MOD-01` to `MOD-04`):** Clean visual hierarchy with a strong verified badge (`VERIFIED`), clear `H1`, and immediate discipline tags. However, **3 of the 11 anchor links in `MOD-04` are broken** (`Admission`, `Eligibility`, `Brochure` point to `#admission`, `#eligibility`, `#brochure`, none of which exist in the DOM), and two labels have spelling errors (`Facilies`, `Ques & Awns`). See [01-desktop-initial-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/01-desktop-initial-top.png).
- **Core College Modules (`MOD-05` to `MOD-09`):** `Highlights` renders 6 clean icon cards (`Type of College`, `Established`, `Location`, `Affiliation`, `Approved By`, `Ratings`). `Overview` provides 7 readable paragraphs. `Courses Offered` renders 17 `.cf_box` cards in a 2-column grid, followed by an **empty 0px `.d_box` div** and a minimal `Fees Structure` box containing only a 1-line 2026–2027 interim fee disclaimer and 2 CTA buttons—**no actual fee breakdown table exists**. See [02-desktop-highlights-overview.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/02-desktop-highlights-overview.png), [04-desktop-courses-grid.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/04-desktop-courses-grid.png), [05-desktop-fees-tags-cta-banner.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/05-desktop-fees-tags-cta-banner.png).
- **Engagement, Media & Outcomes (`MOD-10` to `MOD-16`):**
  - `MOD-10` is a high-contrast orange consultancy banner with `CALL NOW` and `CALLBACK REQUEST`.
  - `MOD-11` (`Facilites`) lists 13 campus facility tiles, but **Swimming Pool lacks an icon** and **ATM reuses the Air Conditioner icon** ([06-desktop-facilities-video.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/06-desktop-facilities-video.png)).
  - `MOD-12` (`Videos`) embeds CareerMarg's own promotional YouTube video (`vtOlP7FztdM` — *"CareerMarg-Best Education Consultancy in India"*) instead of a Chitkara University campus tour.
  - `MOD-13` (`Placement`) presents generic career-support prose and a 4×3 recruiter table (`Infosys` through `Citi Bank`), with **zero salary figures or placement percentages** ([07-desktop-placements.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/07-desktop-placements.png)).
  - `MOD-14` (`FAQ's`) has 3 accordion items whose answers redirect users off-site to `chitkara.edu.in` ([13-interactive-faq-expanded.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/13-interactive-faq-expanded.png)).
  - `MOD-15` (`Reviews`) shows `4 / 5` across 3 reviews (2021–2024), while all 4 category progress bars display `(4.5/5.0)` hardcoded at `width: 90%` ([09-desktop-reviews.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/09-desktop-reviews.png)).
  - `MOD-16` (`Ques. & Ans`) displays `No Question Found` with an `ASK NOW` button ([10-desktop-qna-callback-footer.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/10-desktop-qna-callback-footer.png)).
- **Sidebar, Callback & Global Chrome (`MOD-17` to `MOD-21`):** Sidebar `Other Colleges In The Same Group` lists **Deoband Unani Medical College (U.P)** and **RNB Global University (Rajasthan)**—neither belongs to Chitkara Educational Trust/Group. Sidebar Ad Banner #1 claims `NAAC A++ • NIRF` and promotes a `FREE Smartwatch` offer, contradicting the Highlights card (`NAAC A+`). See [02-desktop-highlights-overview.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/02-desktop-highlights-overview.png), [11-desktop-footer.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/11-desktop-footer.png).

---

## 4. Component Inventory

Across the 21 modules, there are **32 unique component types** totaling **165 component instances** (fully itemized in [COMPONENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/COMPONENT_INVENTORY.csv)).

Notable architectural ratios:
- **Information Cards (41 instances):** Heavily card-driven for Courses (17), Facilities (13), Highlights (6), Reviews (3), and Related Colleges (2).
- **CTA Buttons (46 visible page-level instances):** 34 of the 46 visible CTAs sit inside the 17 course cards (`View Details` + `Apply Now` repeated 17 times).
- **Data Tables (1 instance):** Only 1 table on the entire page (the 12-cell Prominent Recruiters grid in Placements, coded using `<td>` only without `<thead>`/`<th>` headers).
- **Interactive Tabs (0 instances):** Despite having course categories and multiple sections, there are zero category filter tabs, year selector tabs, or fee tabs.
- **Progress Indicators (4 instances):** Used only in Student Reviews, but statically hardcoded (`width: 90%`, `aria-valuenow="25"`, text `(4.5/5.0)`).
- **Modal Forms (4 instances) & Offcanvas Drawer (1 instance):** Handle enquiry capture, review submission, Q&A submission, and mobile navigation.

---

## 5. Content Inventory

The audit identified **14 content categories** and **36 content fields** documented in [CONTENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/CONTENT_INVENTORY.csv).

### Content Coverage & Data Quality Findings
- **Well-Covered Areas:** Institutional identity (name, logo, establishment year, ownership, UGC act details), 7-paragraph overview narrative, 12 prominent recruiters, and CareerMarg counselling contact channels.
- **Data Quality & Consistency Defects Observed:**
  1. **Duplicate & erroneous course cards:** `B.Pharm` appears **four times** with conflicting durations and fees (`B.Pharm (4yrs.) INR 720000/-`, `B.Pharm (2 Yr) INR 330000`, `B.Pharm (3 Yrs.) INR 360000`, and `B.Pharm (3 Yrs.) INR 420000/-`), while `D. Pharm` is listed as `(6 Yrs.)` (likely confused with Pharm.D).
  2. **Wrong `View Details` URL:** `B.Arch (5yrs.)` links to `/college/bpharm-colleges/chitkara-university#admission` instead of a B.Arch course slug.
  3. **Inconsistent fee formatting:** Mixes `INR 330000`, `INR 330000/-`, `250000`, `525000/-`, `372000/-`.
  4. **Accreditation typo & contradiction:** Highlights card writes `PCINCTE` (missing space between PCI and NCTE) and `NAAC A+`, whereas the sidebar banner graphic states `NAAC A++`.
  5. **Title/Description vs. Body Mismatch:** The `<title>` and `<meta name="description">` advertise **Admission, Results, and Scholarships**, yet **none** of those sections exist on the page.

---

## 6. Interactive Functionality Inspection

Every publicly accessible interactive element was tested via `playwright-cli` without submitting forms or modifying external data:

| Component | Initial State | Action Performed | Result After Interaction | Works? | Screenshot Evidence |
|---|---|---|---|---|---|
| Header Hover Menu: `NEET Services` | Hidden submenu | Hover link | Revealed 2 predictor links | Yes | [12-interactive-header-megamenu-colleges.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/12-interactive-header-megamenu-colleges.png) |
| Header Mega-Menu: `Colleges` | Hidden 3-col menu | Hover link | Revealed 24 college category links (UG/PG/Other) | Yes | [12-interactive-header-megamenu-colleges.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/12-interactive-header-megamenu-colleges.png) |
| Header Hover Menu: `MBBS In Abroad` | Hidden submenu | Hover link | Revealed 8 country MBBS links | Yes | — |
| Sub-Nav Anchors (`#academic`, `#courses`, `#facilies`, `#faq`, `#video`, `#placement`, `#comment`, `#reviews`) | `scrollY = 0` | Click each anchor | Smooth-scrolled to matching target section (`scrollY` 482 to 1054.5 depending on viewport/sticky offset) | Yes (8/11) | [01-desktop-initial-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/01-desktop-initial-top.png) |
| Sub-Nav Broken Anchors (`#admission`, `#eligibility`, `#brochure`) | `scrollY = 0`, target ID absent in DOM | Click each anchor | `scrollY` remained `0`; no target section exists | **No (3/11 broken)** | [01-desktop-initial-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/01-desktop-initial-top.png) |
| FAQ Accordions (`#flush56`, `#flush55`, `#flush54`) | All 3 collapsed (`aria-expanded="false"`) | Click each FAQ header | Each expanded (`aria-expanded="true"`), mutually collapsing the previous item (`data-bs-parent`) | Yes | [13-interactive-faq-expanded.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/13-interactive-faq-expanded.png) |
| `Enquire Now` (Sidebar & Fees Box) & `Callback Request` | Modal closed | Click trigger | Opened `#enFormModal` (*"Need Admission Help?"*) with Country, Name, Email, Mobile, Notes, reCAPTCHA v2 | Yes | [14-interactive-modal-enquire.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/14-interactive-modal-enquire.png) |
| Timed Welcome Modal (`#enFormModal.welcome-modal`) | Closed on load | Wait 30s (`delayMs = 30000`) | Auto-opened modal intercepting underlying pointer events; shares duplicate `id="enFormModal"` with enquiry modal | Yes (intrusive) | — |
| `Write A Review` Button | Modal closed | Click button | Opened `#reviewModal` (*"Write a Review"*); bottom `Submit` button is clipped at `1440×900` viewport height | Partial (UI clipping) | [15-interactive-modal-review.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/15-interactive-modal-review.png) |
| `Ask Now` Button | Modal closed | Click button | Opened `#commentModal` (*"Ques & Awns"*) with Name, Email, Question, Captcha | Yes | [16-interactive-modal-qna.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/16-interactive-modal-qna.png) |
| Mobile Offcanvas Menu (`#offcanvasRight`) | Closed off-screen (`left: 1430`) | Click hamburger / trigger offcanvas (`390×844`) | Slid in from right with Login/Sign Up/Apply CTAs, links, and 2 working accordions (`Study Abroad`, `Course By Colleges`) | Yes | [22-mobile-390-menu-open.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/22-mobile-390-menu-open.png) |
| Mobile Footer Link Accordions | Collapsed `+` headers on `390×844` | Click `Important Link` footer heading | Expanded 32-link two-column list (`height: 464px`) | Yes | [23-mobile-390-footer-accordion.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/23-mobile-390-footer-accordion.png) |

---

## 7. Responsive Behaviour

Inspected at Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`):

| Aspect | Desktop (`1440×900`) | Tablet (`768×1024`) | Mobile (`390×844`) |
|---|---|---|---|
| **Page Dimensions & Overflow** | `scrollWidth: 1430`, `scrollHeight: 7713`, no overflow | `scrollWidth: 758`, `scrollHeight: 10549`, no horizontal overflow | `scrollWidth: 380`, `scrollHeight: 11487`, no horizontal overflow |
| **Top Utility Bar** | Full bar (tagline + Apply Now + phone + WhatsApp + Login) | Phone & WhatsApp only | Phone & WhatsApp only |
| **Main Navigation** | Full 6-item horizontal nav + hover mega-menus | Logo + NEET Predictor pill + hamburger (`#offcanvasRight`) | Logo + NEET Predictor pill + hamburger (`#offcanvasRight`) |
| **Hero Banner** | Logo left of H1, wide horizontal layout (`height: 438px`) | Logo above H1, 2-line title | Compact vertical stack, 4-line title |
| **Sub-Nav Anchor Strip** | All 11 links visible in 1 row | Horizontally scrollable container with visible scrollbar | Horizontally scrollable container (first 3–4 items visible) |
| **Highlights Grid** | 4 + 2 multi-column cards | 3×2 grid | 1-column vertical stack |
| **Courses Grid** | 2-column grid (`~450px` cards) | 1-column stack (`666px` cards) | 1-column stack (`326px` cards) |
| **Right Sidebar** | Sticky `306px` rail alongside main column (`top: 587px`) | Non-sticky full-width stack below Q&A (`y: 7851px`, `696px` wide) | Non-sticky full-width stack below Q&A (`y: 9593px`, `356px` wide) |
| **Footer** | 4-column expanded directory | Multi-column/accordion transition | 4 collapsible `+` accordions; sticky bottom bar covers bottom of disclaimer text |
| **Mobile Sticky Bottom Bar** | Hidden (`display: none`) | Visible (`Home`, `Enquiry`, `Call Now`, `WhatsApp`) | Visible (`Home`, `Enquiry`, `Call Now`, `WhatsApp`) |

Screenshot evidence: [17-tablet-768-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/17-tablet-768-top.png), [18-tablet-768-courses-sidebar.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/18-tablet-768-courses-sidebar.png), [19-mobile-390-top.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/19-mobile-390-top.png), [20-mobile-390-courses.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/20-mobile-390-courses.png), [21-mobile-390-footer.png](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/21-mobile-390-footer.png).

---

## 8. Technical & Links Audit Observations

### Console Errors & Network Failures
- **First-Party JavaScript Error (Actual Bug):**
  - `TypeError: $(...).owlCarousel is not a function at https://www.careermarg.com/storage/frontend/custom/js/custom.js:2476:19` (`#blog-slider` initializes Owl Carousel even though `owl.carousel` script is not loaded on this template).
- **Third-Party / Ad-Network Failures (Non-Critical / Environment-Blocked):**
  - `net::ERR_CONNECTION_CLOSED` on `https://static.doubleclick.net/instream/ad_status.js` (inside YouTube embed / ad script).
  - `net::ERR_QUIC_PROTOCOL_ERROR.QUIC_NETWORK_IDLE_TIMEOUT` on `googleads.g.doubleclick.net` and `ad.doubleclick.net` conversion/remarketing requests.
- **Browser Warning:**
  - WebGPU `powerPreference` ignored warning on Windows (`crbug.com/369219127`).

### DOM & Markup Defects
- **Duplicate Element IDs:** `#enFormModal` (appears twice), `#enForm` (3 forms), `#exampleModalLabel` (4 modals), `#flush-headingOne` (3 FAQ items), `#headingOne` / `#headingTwo` (mobile menu), `#RedeemCard` (2 modal buttons), `#name`, `#email`, `#mobile`, `#notes`, `#captcha`.
- **Empty Layout Container:** `<div class="d_box"></div>` (0px height) sits between `Courses offered` and `Fees Structure`.
- **Unmarked Table Headers:** Placement recruiters table uses `<td>` in row 1 without `<thead>`/`<th>` (first row is only styled visually via CSS).
- **Mixed HTTP/HTTPS Outbound Links:** All 4 Chitkara official links in FAQs use `http://` (`http://www.chitkara.edu.in/...`), though they redirect to `https://` with HTTP 200.

### Link Verification Summary
- Sampled 12 critical internal & external URLs (`mca-colleges/chitkara-university`, `bpharm-colleges/chitkara-university`, `apply-now/chitkara-university`, `compare-college?college_1=chitkara-university`, `colleges/bphram-colleges`, `tag/chitkara-university`, `college/rnb-global-university`, `college/deoband-unani-medical-college-hospital-research-centre`, and all 4 `chitkara.edu.in` FAQ links): **all 12 returned HTTP 200 OK**.
- Note: Notice the persistent misspelled URL slug `/colleges/bphram-colleges` (instead of `bpharm`) used in both the mega-menu and footer.
- Note: Core Web Vitals and Lighthouse scores were **not** measured and are not claimed.

---

## 9. SEO Observations

- **Title Tag:** `Chitkara University 2025: Courses, Fees, Admission, Placements, Results, Scholarships` (contains stale year `2025` while Fees disclaimer says `2026-2027` and footer says `2026`; promises `Admission, Results, Scholarships` missing from body).
- **Meta Description:** `Explore Chitkara University 2025 details including courses, fee structure, admission process, placement records, results, and available scholarships. Get the latest updates now!`
- **Canonical URL:** Properly set to `https://www.careermarg.com/college/chitkara-university`.
- **Open Graph:** `og:title`, `og:description`, `og:image`, and `og:url` are populated; `twitter:card` and `meta[name="keywords"]` are absent.
- **Heading Hierarchy Issues:** Single `H1` in hero (`Chitkara University 2025...`), but heading levels jump erratically (`H4` for `Courses & Fee`, `Videos`, `Placement`, `FAQ's`, `Reviews` section titles vs. `H2` for `Highlights`, `Facilites`, `Ques. & Ans`; `H3` -> `H6` inside Placements skipping `H5`).
- **Image Alt Attributes:** 78 total images; 0 broken; 5 missing `alt` attributes (`mobile` mega-menu icon, 2 hidden CAPTCHA images, 2 hidden icon images); 1 incorrect `alt` (`Girls Hostel` image has `alt="Boys Hostel"`).
- **Structured Data (JSON-LD):** 3 blocks detected:
  1. `BreadcrumbList` (`Home -> Colleges -> Chitkara University`) — **present in JSON-LD even though no visible breadcrumb UI exists on the page** (schema/UI parity risk).
  2. `VideoObject` — references YouTube ID `KW7VM8PCaF8` (`1m35s`), which **does not match** the visible embedded video `vtOlP7FztdM`.
  3. `FAQPage` — matches the 3 visible FAQ questions, but answer text contains unescaped HTML entities (`Please&amp;nbsp;Click here&amp;nbsp;.`).

---

## 10. Competitor Strengths

1. **Multi-Channel Lead Capture Without Leaving the Page:** Combines instant modal triggers (`Enquire Now`, `Callback Request`), one-click phone/WhatsApp links, a pre-footer single-field mobile callback bar, and a sticky mobile bottom bar (`Home`, `Enquiry`, `Call Now`, `WhatsApp`).
2. **Clear Two-Column Sticky Rail Pattern:** Keeps `Compare College` and `Enquire Now` persistently reachable throughout the long desktop scroll (`~6300px` main column).
3. **Scannable Card & Icon Grid Formats:** Highlight cards (6 key facts above the fold) and 13 visual facility tiles make quick-scanning effortless compared to dense text walls.
4. **Course-Level Deep Linking & Comparison Entry:** Every course card links directly to a course-specific college route (`/college/<course>/chitkara-university#admission`) and the sidebar pre-populates college comparison (`?college_1=chitkara-university`).
5. **Responsive Mobile Footer Accordions & Offcanvas Navigation:** Collapsing 54 footer links into 4 `+` accordions keeps mobile footer length manageable.

---

## 11. Missing or Weak Content Areas

1. **Zero Fee Structure Table:** Despite having a dedicated `Fees Structure` section and 17 course cards, there is no semester/year tuition breakdown, hostel/mess fee table, security deposit, or scholarship waiver table.
2. **Zero Admission Process, Eligibility, Entrance Exams, Cutoffs, or Important Dates:** The sticky sub-nav advertises `Admission`, `Eligibility`, and `Brochure`, all three of which are **dead links**; entrance exams (JEE Main, CAT, GATE, NATA, CUET) and cutoffs are completely absent.
3. **Zero Quantitative Placement Metrics:** No highest package, average package, median package, placement rate %, or batch-wise placement trend—only generic prose and 12 company names.
4. **Zero Scholarships, Faculty, Rankings (NIRF/QS), Hostel Details, or Campus Photo Gallery:** Only a single campus hero photo exists; no NIRF rank breakdown or scholarship rules despite appearing in `<title>`.
5. **Severe Data Hygiene & Broken UX Details:** Duplicate/wrong `B.Pharm` course cards, `D. Pharm (6 Yrs.)`, `B.Arch` linking to `bpharm-colleges`, hardcoded `4.5/5.0` review bars, unrelated peer colleges (`Deoband Unani` & `RNB Global`) in "Other Colleges In The Same Group", misspelled UI labels (`Facilies`, `Ques & Awns`, `B.Phram`, `Querry`, `PCINCTE`), generic promo video instead of campus video, and a clipping Review modal.

---

## 12. CareerMarg vs Swayam Admission – College Page Benchmarking

### Strategic Takeaways for Swayam Admission
CareerMarg demonstrates **strong conversion mechanics** (sticky action rail, mobile bottom bar, single-field phone callback, pre-filled compare CTA) paired with **weak, unverified academic data depth**. If Swayam Admission combines CareerMarg's low-friction lead/counselling UX with verified, structured, decision-grade college data (fees tables, eligibility/cutoffs, real placement numbers, authentic peer colleges, and zero dead links), Swayam Admission will hold a decisive trust and SEO advantage.

### Prioritized Recommendations for Swayam Admission

#### P0 – Essential Modules & Functionality (Must-Have Launch Baseline)
1. **Verified Hero + Visible Breadcrumb + Working Sticky Section Nav:**
   - Include visible breadcrumbs (`Home > Colleges > State/City > University`) matching `BreadcrumbList` JSON-LD.
   - Ensure every anchor link in the sticky section bar maps 1:1 to a rendered section (hide/omit tabs for sections with no data rather than shipping dead anchors).
2. **Structured Highlights Grid (6–8 Key Facts):**
   - Ownership Type, Established Year, Location (with full address/map link), Statutory Approvals & NAAC Grade (strictly verified, no contradictions), Campus Area, NIRF/Key Ranking.
3. **Clean, Deduplicated Courses & Fee Structure Module:**
   - Replace repetitive flat cards with **Degree/Stream Filter Tabs** (UG / PG / Diploma / PhD) + a **structured Fee Table** showing Course, Specialization count, Duration, Annual/Total Tuition Fee, Hostel Fee range, and Eligibility summary—with standardized currency formatting (`₹3.30 Lakhs` or `INR 3,30,000`).
4. **Dedicated Admission Process, Eligibility & Entrance Exams Module:**
   - Step-by-step admission timeline, accepted entrance exams (JEE Main, CUET, CAT, GATE, etc.), minimum % criteria, and important dates.
5. **Quantitative Placements Module:**
   - KPI summary cards (Highest Package, Average Package, Median Package, Placement Rate %, Total Recruiters) + year-wise comparison table + top recruiter logos/grid.
6. **Non-Intrusive Conversion Funnel:**
   - Sticky desktop right rail (`Apply / Enquire`, `Download Brochure`, `Compare College`), pre-footer 1-field callback widget, and sticky mobile bottom bar (`Call`, `WhatsApp`, `Enquire`) **with bottom padding on footer so nothing is overlapped**, without an aggressive 30s auto-popup that blocks reading.

#### P1 – Important Competitive Features (Differentiation & Decision Support)
1. **Hostel, Mess & Campus Life Breakdown:**
   - Separate Boys/Girls hostel fee tiers (AC vs Non-AC, sharing options), mess inclusions, and verified facility descriptions + campus photo gallery carousel.
2. **Scholarships & Financial Aid Table:**
   - Merit-based, entrance-score-based, sports, and domicile/category scholarships with % fee waiver criteria.
3. **True "Similar / Peer Colleges" Engine:**
   - Dynamically recommend colleges matched by **stream, fee band, ownership type, and region** (avoiding CareerMarg's mistake of showing unrelated medical/distant colleges under "Same Group").
4. **Real, Computed Reviews & Moderated Q&A:**
   - Compute sub-category bars (`Academic`, `Faculty`, `Infrastructure`, `Placements`, `Hostel`) dynamically from verified student reviews with course/graduation-year tags and scrollable modals.
5. **Authentic Campus Video & Downloadable Brochure:**
   - Embed actual university campus/placement video matching `VideoObject` schema, and offer a real PDF brochure download (gated optionally by quick OTP/enquiry).

#### P2 – Advanced Features & Enhancements
1. **Interactive Fee & ROI Calculator:**
   - Let students select Course + Hostel Tier + Scholarship % to calculate net total cost vs. average placement CTC payback.
2. **Entrance Exam Cutoff & Rank Predictor Integration:**
   - Interactive cutoff filter by Exam, Year, Category, and Round/Branch (connecting naturally to Swayam Admission's counselling workflow).
3. **Side-by-Side Sticky College Comparison Drawer:**
   - Allow adding the current college + 1–2 peers to compare Fees, Packages, Approvals, and Cutoffs in a single matrix.

#### P3 – Optional Improvements
1. **Campus Virtual Tour / Map & Distance Matrix:**
   - Embedded interactive campus map showing distance from nearest airport, railway station, and city center.
2. **Alumni Outcomes & Faculty Highlights:**
   - Notable alumni trajectories, student-faculty ratio, and PhD faculty percentage.
3. **Live Application Deadline Countdown & Personalized Shortlist Save:**
   - Bookmark/save college to student dashboard with deadline reminders.

---

## Deliverable Index

1. **Master Report:** [MASTER_AUDIT_REPORT.md](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/MASTER_AUDIT_REPORT.md)
2. **Module Inventory:** [MODULE_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/MODULE_INVENTORY.csv)
3. **Component Inventory:** [COMPONENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/COMPONENT_INVENTORY.csv)
4. **Content Inventory:** [CONTENT_INVENTORY.csv](file:///c:/Users/mdosa/OneDrive/Desktop/swayam-admission/audit/careermarg-chitkara-university/CONTENT_INVENTORY.csv)
5. **Screenshot Evidence Folder (24 PNGs):** `audit/careermarg-chitkara-university/SCREENSHOT_EVIDENCE/`
