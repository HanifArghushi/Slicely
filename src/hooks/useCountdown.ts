import { useState, useEffect } from "react"

interface CountdownResult {
  minutes: number
  seconds: number
  isOverdue: boolean
  isActive: boolean
}

export function useCountdown(
  acceptedAt: string | Date | null,
  prepTime: number | null,
  status: string
): CountdownResult {
  const [remaining, setRemaining] = useState<number>(0)

  const isActive = status === "ACCEPTED" && !!acceptedAt && !!prepTime

  useEffect(() => {
    if (!isActive) return

    const calculate = () => {
      const accepted = new Date(acceptedAt!).getTime()
      const deadline = accepted + prepTime! * 60 * 1000
      setRemaining(Math.floor((deadline - Date.now()) / 1000))
    }

    calculate()
    const interval = setInterval(calculate, 1000)
    return () => clearInterval(interval)
  }, [isActive, acceptedAt, prepTime])

  // split the absolute value, so overdue time reads correctly
  // (e.g. 61 s overdue is -01:01, not -02:01 from flooring a negative number)
  const absolute = Math.abs(remaining)

  return {
    minutes: Math.floor(absolute / 60),
    seconds: absolute % 60,
    isOverdue: isActive && remaining <= 0,
    isActive,
  }
}
