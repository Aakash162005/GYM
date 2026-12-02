import aboutGymImg from "../assets/images/about-gym.jpg";
import strengthImg from "../assets/images/facility-strength.jpg";
import cardioImg from "../assets/images/facility-cardio.jpg";
import weightImg from "../assets/images/facility-weight.jpg";
import functionalImg from "../assets/images/facility-functional.jpg";
import groupImg from "../assets/images/gallery-group.jpg";
import sledImg from "../assets/images/gallery-sled.jpg";
import personalImg from "../assets/images/facility-personal.jpg";

export const GALLERY_ITEMS = [
  {
    id: "gym-floor",
    category: "Gym Interior",
    title: "Main Training Floor & Free Weights",
    caption: "Spacious matte-black dumbbell racks and sunlit functional floor.",
    image: aboutGymImg,
    alt: "Wide view of SmartGym modern interior with dumbbell racks and benches",
  },
  {
    id: "heavy-weights",
    category: "Weightlifting",
    title: "Pro-Grade Dumbbell & Barbell Bay",
    caption: "Urethane dumbbells from 2.5 kg to 60 kg with calibrated plates.",
    image: weightImg,
    alt: "Row of matte black dumbbells on rack inside SmartGym",
  },
  {
    id: "sled-conditioning",
    category: "Functional & Turf",
    title: "High-Intensity Sled Conditioning",
    caption: "25-meter indoor turf lane for power pushes and explosive sprints.",
    image: sledImg,
    alt: "Athlete pushing heavy plate-loaded sled on gym floor",
  },
  {
    id: "battle-ropes",
    category: "Cardio & HIIT",
    title: "Battle Ropes & Kettlebell Zone",
    caption: "Metabolic conditioning tools for full-body endurance and fat burn.",
    image: functionalImg,
    alt: "Athlete training with battle ropes and kettlebells under red rim lighting",
  },
  {
    id: "cardio-row",
    category: "Cardio Sessions",
    title: "Commercial Cardio Studio",
    caption: "Dedicated treadmill and ergometer bay with panoramic natural light.",
    image: cardioImg,
    alt: "Row of modern commercial treadmills in SmartGym cardio area",
  },
  {
    id: "group-sessions",
    category: "Group Workouts",
    title: "Coach-Led Group Mobility & Core",
    caption: "Energizing small-group sessions built around community accountability.",
    image: groupImg,
    alt: "Members participating in a group fitness workout class",
  },
  {
    id: "power-rack",
    category: "Strength Zone",
    title: "Olympic Lifting Platforms",
    caption: "Dedicated power cages and bumper plates for heavy compound lifts.",
    image: strengthImg,
    alt: "Loaded Olympic barbell inside a black power rack",
  },
  {
    id: "personal-coaching",
    category: "Trainer Sessions",
    title: "1-on-1 Personal Coaching",
    caption: "Hands-on technique guidance and structured progressive programming.",
    image: personalImg,
    alt: "Personal trainer guiding a member during a strength training session",
  },
];
