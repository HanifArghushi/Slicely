"use client"

import React, { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Pizza } from "lucide-react"

interface AnimatedLogoProps {
  size?: "sm" | "md"
  spinInterval?: number // seconds between spins
}

const sizeClasses = {
  sm: { icon: "w-6 h-6", text: "text-xl" },
  md: { icon: "w-8 h-8", text: "text-2xl" },
}

const AnimatedLogo: React.FC<AnimatedLogoProps> = ({
  size = "md",
  spinInterval = 10, // spin every 10 seconds by default
}) => {
  const [rotation, setRotation] = useState(0)

  // trigger a spin of the icon every X seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setRotation(prev => prev + 360)
    }, spinInterval * 1000)

    return () => clearInterval(interval)
  }, [spinInterval])

  const classes = sizeClasses[size]

  return (
    <motion.div
      className="flex flex-shrink-0 items-center gap-2"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      aria-label="Slicely"
    >
      <motion.span
        className="inline-flex text-red-600"
        animate={{ rotate: rotation }}
        transition={{ duration: 0.6, ease: "easeInOut" }}
        aria-hidden="true"
      >
        <Pizza className={classes.icon} strokeWidth={2.25} />
      </motion.span>
      <span className={`${classes.text} font-extrabold tracking-tight text-gray-900`}>
        Slice<span className="text-red-600">ly</span>
      </span>
    </motion.div>
  )
}

export default AnimatedLogo
