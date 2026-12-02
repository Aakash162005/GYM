import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

const VARIANTS = {
  primary:
    "bg-[#E21D35] text-white border border-transparent hover:bg-[#FF3048] shadow-[0_8px_24px_rgba(226,29,53,0.3)] hover:shadow-[0_10px_30px_rgba(255,48,72,0.45)]",
  outline:
    "bg-black/45 text-white border border-white/25 hover:border-[#E21D35] hover:bg-white/5",
  ghost:
    "bg-transparent text-[#B7B7B7] border border-transparent hover:text-white hover:bg-white/5",
};

export function SmartButton({
  children,
  variant = "primary",
  className = "",
  to,
  href,
  type = "button",
  onClick,
  fullWidth = false,
  ...rest
}) {
  const reduced = useReducedMotion();
  const baseClass = `inline-flex items-center justify-center gap-2.5 whitespace-nowrap min-h-[46px] px-5 py-2.5 rounded-lg font-semibold text-sm tracking-wide transition-colors duration-200 select-none ${
    fullWidth ? "w-full" : ""
  } ${VARIANTS[variant] || VARIANTS.primary} ${className}`;

  const motionProps = reduced
    ? {}
    : {
        whileHover: { y: -1.5 },
        whileTap: { scale: 0.975 },
        transition: { duration: 0.16, ease: "easeOut" },
      };

  if (to) {
    return (
      <motion.div {...motionProps} className={fullWidth ? "w-full" : "inline-block"}>
        <Link to={to} className={baseClass} onClick={onClick} {...rest}>
          {children}
        </Link>
      </motion.div>
    );
  }

  if (href) {
    return (
      <motion.a href={href} className={baseClass} onClick={onClick} {...motionProps} {...rest}>
        {children}
      </motion.a>
    );
  }

  return (
    <motion.button type={type} className={baseClass} onClick={onClick} {...motionProps} {...rest}>
      {children}
    </motion.button>
  );
}
