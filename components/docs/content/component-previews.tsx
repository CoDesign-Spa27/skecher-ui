import { WheelCarouselPreview } from "@/components/docs/content/3d-wheel-carousel-preview";
import { AppleMailTabsPreview } from "@/components/docs/content/apple-mail-tabs-preview";
import {
  DialedAddToCartPreview,
  DialedAiChatBoxPreview,
  DialedAiOrbPreview,
  DialedDitherCreditCardPreview,
  DialedDockPreview,
  DialedInteractiveGridHeroPreview,
  DialedMagazineScrollerPreview,
  DialedMorphStackPreview,
  DialedScrollRevealTextPreview,
  DialedSnapTextPreview,
} from "@/components/docs/content/component-preview-dials";
import { CookieConsentPreview } from "@/components/docs/content/cookie-consent-preview";
import { DeploymentProcessPreview } from "@/components/docs/content/deployment-process-preview";
import { ExpandableMobileNavPreview } from "@/components/docs/content/expandable-mobile-nav-preview";
import { GlitchTypewriterPreview } from "@/components/docs/content/glitch-typewriter-preview";
import { GooeyChipFilterPreview } from "@/components/docs/content/gooey-chip-filter-preview";
import { GooeyOtpInputPreview } from "@/components/docs/content/gooey-otp-input-preview";
import { GooeyTooltipPreview } from "@/components/docs/content/gooey-tooltip-preview";
import { HalftoneAreaChartPreview } from "@/components/docs/content/halftone-area-chart-preview";
import { HalftoneRevealPreview } from "@/components/docs/content/halftone-reveal-preview";
import { MigrationLedgerPreview } from "@/components/docs/content/migration-ledger-preview";
import { GitMergeFlowPreview } from "@/components/docs/content/git-merge-flow-preview";
import { ValidationCursorPreview } from "@/components/docs/content/validation-cursor-preview";
import { LiquidMorphologySlideshowPreview } from "@/components/docs/content/liquid-morphology-slideshow-preview";
import { MorphMenuPreview } from "@/components/docs/content/morph-menu-preview";
import { SlidingPanelPreview } from "@/components/docs/content/sliding-panel-preview";
import { SpringSliderPreview } from "@/components/docs/content/spring-slider-preview";
import { TableOfContentPreview } from "@/components/docs/content/table-of-content-preview";
import { VelocityTabsPreview } from "@/components/docs/content/velocity-tabs-preview";
import { AnimatedBook } from "@/components/ui-components/animated-book";
import GooeyToolbar from "@/components/ui-components/gooey-toolbar";
import { ImageDensityGrid } from "@/components/ui-components/image-density-grid";
import { ImageGlide } from "@/components/ui-components/image-glide";
import { Social } from "@/components/ui-components/liquid-glass-social";
import { MorphingActionDock } from "@/components/ui-components/morphing-action-dock";
import { BlurredText } from "@/components/ui-components/streaming-text";
import { MorphingText } from "@/components/ui-components/text-morphing";

export const COMPONENT_PREVIEWS = {
  "3d-wheel-carousel": <WheelCarouselPreview />,
  "add-to-cart": <DialedAddToCartPreview />,
  "animated-book": (
    <AnimatedBook
      aria-label="Preview the animated book"
      className="w-48 sm:w-60"
      coverImage="/pfp.png"
      coverImageAlt="Profile portrait used as the book cover"
    />
  ),
  "apple-mail-tabs": <AppleMailTabsPreview />,
  "ai-chat-box": <DialedAiChatBoxPreview />,
  "ai-orb": <DialedAiOrbPreview />,
  "cookie-consent": <CookieConsentPreview />,
  "dither-credit-card": <DialedDitherCreditCardPreview />,
  dock: <DialedDockPreview />,
  "expandable-mobile-nav": <ExpandableMobileNavPreview />,
  "gooey-chip-filter": <GooeyChipFilterPreview />,
  "gooey-otp-input": <GooeyOtpInputPreview />,
  "deployment-process": <DeploymentProcessPreview />,
  "gooey-toolbar": <GooeyToolbar />,
  "gooey-tooltip": <GooeyTooltipPreview />,
  "glitch-typewriter": <GlitchTypewriterPreview />,
  "halftone-area-chart": <HalftoneAreaChartPreview />,
  "halftone-reveal": <HalftoneRevealPreview />,
  "validation-cursor": <ValidationCursorPreview />,
  "migration-ledger": <MigrationLedgerPreview />,
  "git-merge-flow": <GitMergeFlowPreview />,
  "image-density-grid": <ImageDensityGrid />,
  "image-glide": <ImageGlide />,
  "interactive-grid-hero": <DialedInteractiveGridHeroPreview />,
  "liquid-glass-social": <Social />,
  "liquid-morphology-slideshow": <LiquidMorphologySlideshowPreview />,
  "magazine-scroller": <DialedMagazineScrollerPreview />,
  "morph-stack": <DialedMorphStackPreview />,
  "morph-menu": <MorphMenuPreview />,
  "morphing-action-dock": <MorphingActionDock />,
  "scroll-reveal-text": <DialedScrollRevealTextPreview />,
  "sliding-panel": <SlidingPanelPreview />,
  "snap-text": <DialedSnapTextPreview />,
  "spring-slider": <SpringSliderPreview />,
  "streaming-text": (
    <BlurredText
      text="Stop acting as if life is a rehearsal."
      className="max-w-4xl text-center font-raleway text-2xl font-medium sm:text-3xl lg:text-4xl"
    />
  ),
  "table-of-content": <TableOfContentPreview />,
  "text-morphing": (
    <MorphingText
      texts={[
        "AI begins analyzing your data...",
        "Processing information and finding patterns...",
        "Generating intelligent responses...",
        "Learning and adapting to improve results...",
        "AI process complete: ready for your next command...",
      ]}
      className="max-w-4xl whitespace-normal text-center font-raleway text-sm font-medium leading-tight sm:text-2xl md:text-3xl lg:text-4xl"
    />
  ),
  "velocity-tabs": <VelocityTabsPreview />,
} satisfies Record<string, React.ReactNode>;

export function getComponentPreview(slug: string) {
  return COMPONENT_PREVIEWS[slug as keyof typeof COMPONENT_PREVIEWS];
}
