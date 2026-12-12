import { Music, Palette, Clapperboard, Gamepad2, PartyPopper, Trophy, HeartPulse, Mountain,
  GraduationCap, Hammer, Cpu, BriefcaseBusiness, Users, Utensils, HandHeart, Cake, Baby, Shapes } from "lucide-react";
import type { LucideIcon, LucideProps } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  Music, "Arts & Culture": Palette, Film: Clapperboard, Gaming: Gamepad2,
  Nightlife: PartyPopper, Sports: Trophy, "Fitness & Wellness": HeartPulse,
  "Outdoors & Adventure": Mountain, Education: GraduationCap, "Workshops & DIY": Hammer,
  Technology: Cpu, "Business & Networking": BriefcaseBusiness, "Social & Meetups": Users,
  "Food & Drink": Utensils, "Community & Volunteering": HandHeart,
  "Birthdays & Celebrations": Cake, "Family & Kids": Baby, Other: Shapes,
};

export default function CategoryGlyph({ name, ...props }: { name: string } & LucideProps) {
  const Icon = icons[name] ?? Shapes;
  return <Icon {...props} />;
}
