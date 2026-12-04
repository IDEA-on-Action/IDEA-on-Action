import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import logoFull from "@/assets/logo-full.webp";
import { useSiteText } from "@/lib/site-text";

// Constants
const ANIMATION_DELAYS = {
  FLOAT_1: '0s',
  FLOAT_2: '1s',
  FADE_IN: '0.2s'
} as const;

const HERO_CONTENT = {
  BADGE_TEXT: "아이디어 실험실 & 프로덕트 스튜디오",
  MAIN_TITLE: "생각을 멈추지 않고,",
  GRADIENT_TITLE: "행동으로 옮깁니다",
  SLOGAN: "KEEP AWAKE, LIVE PASSIONATE",
  DESCRIPTION: "아이디어 실험실이자 커뮤니티형 프로덕트 스튜디오로,\n투명한 개발 과정과 함께 혁신적인 프로젝트를 만들어갑니다",
  CTA_PRIMARY: "서비스 살펴보기",
  CTA_SECONDARY: "프로젝트 보기"
} as const;

interface HeroProps {
  className?: string;
}

const Hero = ({ className = "" }: HeroProps) => {
  const navigate = useNavigate();
  const { tx } = useSiteText();

  const handleStartFree = () => {
    navigate('/services');
  };

  const handleViewProjects = () => {
    navigate('/portfolio');
  };
  return (
    <section className={`relative min-h-screen flex items-center justify-center overflow-hidden pt-16 ${className}`}>
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-hero" />
      
      {/* Animated Glow Elements */}
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" 
        style={{ animationDelay: ANIMATION_DELAYS.FLOAT_1 }}
        aria-hidden="true"
      />
      <div 
        className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" 
        style={{ animationDelay: ANIMATION_DELAYS.FLOAT_2 }}
        aria-hidden="true"
      />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center animate-fade-in">
          {/* Logo */}
          <div className="mb-8 animate-fade-in">
            <img
              src={logoFull}
              alt="VIBE WORKING - KEEP AWAKE, LIVE PASSIONATE"
              className="h-20 md:h-24 w-auto mx-auto"
              width={1920}
              height={832}
              loading="eager"
              fetchPriority="high"
            />
          </div>

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 backdrop-blur-sm border border-primary/20 mb-8">
            <Sparkles className="w-4 h-4 text-primary" aria-hidden="true" />
            <span className="text-sm text-muted-foreground">{tx(HERO_CONTENT.BADGE_TEXT)}</span>
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            {tx(HERO_CONTENT.MAIN_TITLE)}
            <br />
            <span className="bg-gradient-primary bg-clip-text text-transparent">
              {tx(HERO_CONTENT.GRADIENT_TITLE)}
            </span>
          </h1>

          {/* Slogan */}
          <p className="text-2xl md:text-3xl font-semibold text-accent mb-4">
            {HERO_CONTENT.SLOGAN}
          </p>

          {/* Description */}
          <p className="text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
            {tx(HERO_CONTENT.DESCRIPTION).split('\n').map((line, index) => (
              <span key={index}>
                {line}
                {index === 0 && <br className="hidden md:block" />}
              </span>
            ))}
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              className="bg-gradient-primary hover:opacity-90 text-lg px-8 shadow-glow group"
              aria-label={tx("서비스 살펴보기")}
              onClick={handleStartFree}
            >
              {tx(HERO_CONTENT.CTA_PRIMARY)}
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 border-primary/30 hover:bg-primary/10"
              aria-label={tx("프로젝트 보기")}
              onClick={handleViewProjects}
            >
              {tx(HERO_CONTENT.CTA_SECONDARY)}
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" aria-hidden="true" />
    </section>
  );
};

export default Hero;
