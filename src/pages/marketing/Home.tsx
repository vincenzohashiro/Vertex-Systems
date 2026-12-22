import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import Hero from '../../components/marketing/Hero'
import { Divisions, Integrated, Introduction, WhyVertex } from '../../components/marketing/HomeSections'
import NextStep from '../../components/marketing/NextStep'

export default function Home() {
  const location = useLocation()

  useEffect(() => {
    const id = (location.state as { scrollTo?: string } | null)?.scrollTo
    if (id) {
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }))
    }
  }, [location.state])

  return (
    <>
      <Hero />
      <Introduction />
      <Divisions />
      <Integrated />
      <WhyVertex />
      <NextStep />
    </>
  )
}
