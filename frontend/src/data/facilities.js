import strengthImg from "../assets/images/facility-strength.jpg";
import cardioImg from "../assets/images/facility-cardio.jpg";
import weightImg from "../assets/images/facility-weight.jpg";
import functionalImg from "../assets/images/facility-functional.jpg";
import personalImg from "../assets/images/facility-personal.jpg";

export const FACILITIES = [
  {
    id: "strength-training",
    title: "Strength Training",
    shortTitle: "Strength",
    iconName: "Dumbbell",
    image: strengthImg,
    alt: "Olympic barbell and power rack in the SmartGym strength training zone",
    description:
      "Competition-grade power racks, Olympic barbells, and calibrated plates built for progressive overload and raw power.",
    highlights: [
      "8 heavy-duty power cages & deadlift platforms",
      "Calibrated bumper plates & specialty bars",
      "Chalk-friendly lifting bays",
    ],
  },
  {
    id: "cardio-training",
    title: "Cardio Training",
    shortTitle: "Cardio",
    iconName: "Activity",
    image: cardioImg,
    alt: "Modern commercial treadmills inside SmartGym cardio studio",
    description:
      "High-performance curved treadmills, air bikes, and rowing ergometers for heart-rate conditioning and fat loss.",
    highlights: [
      "Curved motorless sprint treadmills",
      "Concept2 rowers & assault air bikes",
      "Heart-rate zone & endurance tracking",
    ],
  },
  {
    id: "weight-training",
    title: "Weight Training",
    shortTitle: "Weights",
    iconName: "Disc",
    image: weightImg,
    alt: "Matte black dumbbells neatly lined along the SmartGym free weights rack",
    description:
      "Precision dumbbells up to 60 kg, selectorized machines, and ergonomic benches tailored for hypertrophy.",
    highlights: [
      "Urethane dumbbells from 2.5 kg to 60 kg",
      "Biomechanically tuned plate-loaded machines",
      "Dedicated cable crossover & isolation rigs",
    ],
  },
  {
    id: "functional-training",
    title: "Functional Training",
    shortTitle: "Functional",
    iconName: "Flame",
    image: functionalImg,
    alt: "Athlete performing battle rope conditioning on SmartGym functional turf",
    description:
      "Indoor sprint turf, battle ropes, sleds, and kettlebells designed for athletic agility, core stability, and HIIT.",
    highlights: [
      "25-meter high-grip indoor sprint turf",
      "Competition kettlebells, plyo boxes & sleds",
      "Daily coach-led metabolic conditioning",
    ],
  },
  {
    id: "personal-training",
    title: "Personal Training",
    shortTitle: "Personal",
    iconName: "UserCheck",
    image: personalImg,
    alt: "Certified personal trainer coaching a SmartGym member on strength technique",
    description:
      "One-on-one coaching with tailored workout programming, posture correction, and realistic nutrition guidance.",
    highlights: [
      "1-on-1 form analysis & mobility screening",
      "Custom periodized training blocks",
      "Weekly body-composition check-ins",
    ],
  },
];
