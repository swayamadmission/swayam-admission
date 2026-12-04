import React from "react";
import { Link, useNavigate } from "react-router";
import { Home } from "lucide-react";
import logoImg from "../../assets/SA_logo.jpg";

export default function NotFoundPage() {
  const navigate = useNavigate();

  const handleGoBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <section className="py-8 sm:py-12 px-4 sm:px-6 bg-[#F8FAFC] min-h-[calc(100vh-140px)] flex items-center">
      <div className="max-w-6xl mx-auto w-full">
        {/* Main Rounded Hero Card matching reference layout in Swayam Admission palette */}
        <div
          className="relative overflow-hidden rounded-[28px] sm:rounded-[36px] border border-[#4A7B5B]/12 shadow-sm px-6 sm:px-10 lg:px-14 py-10 sm:py-14 lg:py-16"
          style={{
            background: "linear-gradient(135deg, #F1F6F3 0%, #EBF3EE 55%, #F5F8F6 100%)",
          }}
        >
          {/* Delicate Flowing Background Wave Lines (like reference screenshot) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 620"
            fill="none"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
          >
            <path
              d="M-60 440 C 180 350, 360 520, 620 420 C 860 328, 1020 390, 1260 280"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M-40 260 C 210 190, 440 310, 720 200 C 920 120, 1080 155, 1260 110"
              stroke="#FFFFFF"
              strokeWidth="1.75"
            />
            <path
              d="M60 640 C 210 470, 310 380, 560 410 C 790 438, 960 545, 1210 510"
              stroke="#FFFFFF"
              strokeWidth="1.75"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-6">
            {/* LEFT COLUMN: Branding, Ooops..., Page not found, Copy & CTA */}
            <div className="lg:col-span-5 text-center lg:text-left order-2 lg:order-1">
              {/* Swayam Admission Brand Pill */}
              <Link
                to="/"
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/90 border border-[#4A7B5B]/15 shadow-2xs mb-6 hover:border-[#4A7B5B]/35 transition-colors"
              >
                <img
                  src={logoImg}
                  alt="Swayam Admission"
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span
                  className="tracking-wide uppercase text-[#4A7B5B]"
                  style={{
                    fontFamily: "'Gagalin', sans-serif",
                    fontSize: "13px",
                    letterSpacing: "0.04em",
                  }}
                >
                  Swayam Admission
                </span>
              </Link>

              <h1
                className="mb-1.5 tracking-tight"
                style={{
                  fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                  fontSize: "clamp(38px, 5.2vw, 54px)",
                  fontWeight: 800,
                  lineHeight: 1.08,
                  color: "#1B3427",
                }}
              >
                Ooops...
              </h1>

              <h2
                className="mb-5"
                style={{
                  fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                  fontSize: "clamp(24px, 3.2vw, 34px)",
                  fontWeight: 400,
                  lineHeight: 1.2,
                  color: "#2B4A39",
                }}
              >
                Page not found
              </h2>

              <p
                className="max-w-md mx-auto lg:mx-0 mb-8"
                style={{
                  fontSize: "14px",
                  lineHeight: 1.7,
                  color: "#52665B",
                }}
              >
                The page you are looking for doesn&apos;t exist, may have been
                moved, or the link is outdated. Let&apos;s get you back to exploring
                verified colleges, courses, and admission guidance.
              </p>

              <div className="flex items-center justify-center lg:justify-start gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="px-7 py-3 bg-[#4A7B5B] hover:bg-[#3b664a] text-white rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-[0.98]"
                  style={{ fontSize: "14px", fontWeight: 600 }}
                >
                  Go Back
                </button>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-[#E8F3EC] text-[#4A7B5B] border border-[#4A7B5B]/20 rounded-xl shadow-2xs transition-all"
                  style={{ fontSize: "14px", fontWeight: 600 }}
                >
                  <Home size={15} />
                  <span>Back to Home</span>
                </Link>
              </div>
            </div>

            {/* RIGHT COLUMN: 404 Heading + Unplugged Characters Vector Illustration */}
            <div className="lg:col-span-7 order-1 lg:order-2 flex flex-col items-center justify-center">
              <div className="w-full max-w-[560px] mx-auto select-none">
                {/* Centered 404 Title right above the illustration gap */}
                <div className="text-center mb-1">
                  <div
                    style={{
                      fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
                      fontSize: "clamp(48px, 6.5vw, 72px)",
                      fontWeight: 800,
                      lineHeight: 0.95,
                      color: "#1B3427",
                      letterSpacing: "0.02em",
                    }}
                  >
                    404
                  </div>
                  <div
                    className="mt-1"
                    style={{
                      fontSize: "clamp(14px, 1.8vw, 18px)",
                      fontWeight: 500,
                      color: "#4A7B5B",
                    }}
                  >
                    Page not found
                  </div>
                </div>

                {/* Custom Flat Vector Illustration (matching reference pose & unplugged cord motif in #4A7B5B palette) */}
                <svg
                  viewBox="0 0 600 370"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="Disconnected plugs 404 illustration"
                >
                  {/* Soft Botanical Leaf Sprigs (Background) */}
                  <g fill="#D5E3DA" opacity="0.9">
                    {/* Left top sprig */}
                    <path d="M122 104 C104 82, 108 58, 122 48 C134 62, 134 86, 122 104 Z" />
                    <path d="M116 112 C90 104, 82 84, 92 70 C108 76, 118 94, 116 112 Z" />
                    <path d="M126 114 C144 96, 160 100, 162 114 C150 124, 134 122, 126 114 Z" />
                    {/* Bottom center sprig */}
                    <path d="M142 308 C122 288, 120 264, 136 254 C148 268, 152 290, 142 308 Z" />
                    <path d="M132 316 C106 312, 98 294, 106 280 C122 282, 132 298, 132 316 Z" />
                    <path d="M148 318 C166 298, 184 302, 186 316 C174 328, 158 326, 148 318 Z" />
                    {/* Right top oak-style leaf */}
                    <path d="M460 118 C450 96, 456 68, 474 62 C486 78, 482 104, 460 118 Z" />
                    <path d="M464 120 C486 108, 504 114, 502 128 C488 136, 472 132, 464 120 Z" />
                    <path d="M454 120 C432 106, 424 114, 428 128 C440 134, 450 130, 454 120 Z" />
                    {/* Far right small sprig */}
                    <path d="M538 190 C542 172, 558 164, 566 174 C562 188, 548 194, 538 190 Z" />
                    <path d="M536 196 C552 192, 566 202, 562 214 C550 214, 538 206, 536 196 Z" />
                  </g>

                  {/* Organic Sage Mint Blobs */}
                  <path
                    d="M72 184 C52 142, 74 96, 122 106 C172 116, 224 148, 256 192 C282 228, 260 278, 206 280 C150 282, 92 226, 72 184 Z"
                    fill="#CBE5D3"
                  />
                  <ellipse cx="192" cy="308" rx="30" ry="26" fill="#CBE5D3" />
                  <ellipse cx="484" cy="148" rx="22" ry="20" fill="#CBE5D3" />
                  <path
                    d="M424 238 C436 184, 504 166, 542 204 C578 240, 564 304, 512 316 C458 328, 412 292, 424 238 Z"
                    fill="#CBE5D3"
                  />

                  {/* Left Character Cable (Brand Green #4A7B5B) */}
                  <path
                    d="M28 212 C 62 222, 86 244, 120 220 C 166 188, 130 136, 108 118 C 86 100, 106 72, 138 78 C 170 84, 198 118, 224 122"
                    stroke="#4A7B5B"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Right Character Cable (Brand Green #4A7B5B) */}
                  <path
                    d="M366 156 C 402 184, 434 234, 476 232 C 510 230, 532 254, 568 292"
                    stroke="#4A7B5B"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Center Electric Disconnection Sparks */}
                  <g stroke="#1B3427" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M282 104 L298 116 L292 128" />
                    <path d="M318 82 L309 102 L320 108 L311 124" />
                    <path d="M346 98 L330 116 L342 122" />
                    <path d="M284 148 L301 138 L296 152 L310 148" />
                    <path d="M332 146 L321 158 L334 166" />
                  </g>
                  {/* Warm Swayam Gold Spark Accent Dots */}
                  <circle cx="308" cy="133" r="3" fill="#F0AE1A" />
                  <circle cx="328" cy="130" r="2.2" fill="#4A7B5B" />

                  {/* LEFT CHARACTER (Woman holding socket plug) */}
                  <g>
                    {/* Back hair */}
                    <path
                      d="M190 42 C172 42, 160 58, 158 76 C152 78, 146 88, 152 98 C144 106, 148 122, 162 122 C178 122, 194 114, 202 96 C214 70, 208 42, 190 42 Z"
                      fill="#16281F"
                    />
                    {/* Hair highlight waves */}
                    <path
                      d="M170 62 C164 72, 164 84, 170 92 M162 84 C156 92, 158 104, 166 108"
                      stroke="#345644"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    {/* Legs (Deep Emerald Slate) */}
                    <path
                      d="M174 174 C172 198, 186 214, 214 222 L238 228 L234 278 L250 280 L256 218 C258 206, 248 198, 232 194 L208 186 L204 166 Z"
                      fill="#1B3427"
                    />
                    {/* Second leg */}
                    <path
                      d="M196 172 C202 196, 224 206, 248 210 L264 268 L278 266 L268 202 C266 190, 256 184, 240 180 L214 168 Z"
                      fill="#152A1F"
                    />

                    {/* Sneakers (Swayam Green #4A7B5B + white sole) */}
                    <g>
                      <path d="M234 276 L248 278 L250 288 L224 290 C222 284, 228 278, 234 276 Z" fill="#4A7B5B" />
                      <path d="M223 289 L251 288 L251 292 L223 293 Z" fill="#FFFFFF" />
                      <path d="M264 266 L278 264 L283 275 L254 278 C252 272, 258 267, 264 266 Z" fill="#4A7B5B" />
                      <path d="M253 277 L283 274 L284 278 L254 281 Z" fill="#FFFFFF" />
                    </g>

                    {/* Torso Sweater */}
                    <path
                      d="M180 96 C170 100, 162 114, 160 134 L170 178 L206 172 L208 126 C206 108, 196 94, 180 96 Z"
                      fill="#213E2F"
                    />
                    {/* Sweater Mint Polka Dots */}
                    <g fill="#A7D4B6" opacity="0.85">
                      <circle cx="174" cy="116" r="2.2" />
                      <circle cx="188" cy="112" r="2.2" />
                      <circle cx="196" cy="126" r="2.2" />
                      <circle cx="170" cy="136" r="2.2" />
                      <circle cx="184" cy="138" r="2.2" />
                      <circle cx="194" cy="148" r="2.2" />
                      <circle cx="176" cy="158" r="2.2" />
                      <circle cx="190" cy="164" r="2.2" />
                    </g>

                    {/* Back Arm reaching behind socket */}
                    <path
                      d="M196 102 L238 112 L258 96 L264 104 L242 122 C238 125, 233 126, 228 124 L194 114 Z"
                      fill="#213E2F"
                    />
                    <circle cx="264" cy="96" r="6" fill="#F0B59A" />

                    {/* Neck & Head */}
                    <path d="M184 82 L196 84 L194 98 L182 96 Z" fill="#E39E80" />
                    <ellipse cx="194" cy="68" rx="14" ry="16" fill="#F0B59A" />
                    {/* Face features */}
                    <circle cx="199" cy="66" r="1.8" fill="#1B3427" />
                    <circle cx="206" cy="65" r="1.6" fill="#1B3427" />
                    <path d="M202 68 L204 72 L200 73" stroke="#D38567" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M198 76 C201 78, 204 77, 206 75" stroke="#1B3427" strokeWidth="1.5" strokeLinecap="round" />
                    {/* Front hair swoop */}
                    <path
                      d="M180 64 C180 50, 198 46, 208 56 C202 58, 192 58, 186 68 C184 74, 182 78, 178 78 Z"
                      fill="#16281F"
                    />

                    {/* Large Green Socket Plug Held by Left Character */}
                    <g transform="translate(216 100) rotate(12)">
                      <path d="M0 14 L18 10 L18 30 L0 26 Z" fill="#3B684B" />
                      <rect x="16" y="6" width="24" height="28" rx="5" fill="#4A7B5B" />
                      <rect x="40" y="3" width="12" height="34" rx="4" fill="#5D926F" />
                      <rect x="44" y="9" width="4" height="22" rx="2" fill="#2D523A" />
                    </g>

                    {/* Front Arm holding socket */}
                    <path
                      d="M170 112 L192 140 L226 130 L228 139 L190 151 C185 153, 179 150, 176 145 L160 122 Z"
                      fill="#294D3B"
                    />
                    <circle cx="231" cy="132" r="6" fill="#F0B59A" />
                  </g>

                  {/* RIGHT CHARACTER (Man floating horizontally holding 2-prong plug) */}
                  <g>
                    {/* Right floating legs */}
                    <path
                      d="M412 222 L462 246 L496 290 L512 280 L476 232 C472 226, 464 222, 456 220 L424 206 Z"
                      fill="#152A1F"
                    />
                    <path
                      d="M402 232 L442 268 L468 318 L484 310 L456 254 C452 246, 444 240, 434 234 L412 216 Z"
                      fill="#1B3427"
                    />

                    {/* Sneakers (Swayam Green #4A7B5B + white sole) */}
                    <g>
                      <path d="M498 286 L512 278 L522 296 L504 298 C500 296, 498 290, 498 286 Z" fill="#4A7B5B" />
                      <path d="M512 276 L524 295 L527 293 L515 274 Z" fill="#FFFFFF" />
                      <path d="M468 314 L483 308 L491 326 L473 328 C469 325, 468 320, 468 314 Z" fill="#4A7B5B" />
                      <path d="M483 306 L494 325 L497 323 L486 304 Z" fill="#FFFFFF" />
                    </g>

                    {/* Back extended arm */}
                    <path
                      d="M418 184 L468 206 L484 218 L478 225 L460 214 L412 194 Z"
                      fill="#213E2F"
                    />
                    <circle cx="484" cy="222" r="6" fill="#F5C7B2" />

                    {/* Torso Sweater */}
                    <path
                      d="M380 172 C390 162, 408 164, 422 178 L434 214 L398 230 L374 198 C370 190, 372 178, 380 172 Z"
                      fill="#213E2F"
                    />
                    {/* Crisp White/Mint Chest Stripes */}
                    <path d="M386 178 L418 172" stroke="#DCECE1" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M382 186 L422 180" stroke="#DCECE1" strokeWidth="2.5" strokeLinecap="round" />

                    {/* Neck & Head */}
                    <path d="M394 152 L408 158 L402 172 L388 166 Z" fill="#E8B098" />
                    <ellipse cx="406" cy="144" rx="14" ry="16" fill="#F5C7B2" />
                    {/* Hair */}
                    <path
                      d="M392 140 C392 124, 412 120, 422 132 C426 138, 422 150, 416 154 C414 146, 410 140, 404 140 C398 140, 396 144, 392 140 Z"
                      fill="#16281F"
                    />
                    {/* Facial expression */}
                    <circle cx="397" cy="142" r="1.7" fill="#1B3427" />
                    <circle cx="404" cy="143" r="1.7" fill="#1B3427" />
                    <path d="M396 149 C399 151, 403 151, 406 149" stroke="#1B3427" strokeWidth="1.4" strokeLinecap="round" />

                    {/* Large Green 2-Prong Plug Held by Right Character */}
                    <g transform="translate(332 108) rotate(32)">
                      {/* Two metallic prongs */}
                      <rect x="-14" y="8" width="16" height="4.5" rx="2" fill="#9BB5A4" />
                      <rect x="-14" y="19" width="16" height="4.5" rx="2" fill="#9BB5A4" />
                      {/* Plug head */}
                      <rect x="2" y="2" width="11" height="28" rx="3" fill="#5D926F" />
                      <rect x="13" y="5" width="24" height="22" rx="4" fill="#4A7B5B" />
                      <path d="M37 10 L52 13 L52 19 L37 22 Z" fill="#3B684B" />
                    </g>

                    {/* Front Arm reaching forward to hold plug */}
                    <path
                      d="M388 182 L352 168 L344 146 L354 142 L361 159 L394 172 Z"
                      fill="#294D3B"
                    />
                    <circle cx="348" cy="140" r="6" fill="#F5C7B2" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
