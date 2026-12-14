import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import AboutTeam from '../../components/marketing/AboutTeam'
import ClientWork from '../../components/marketing/ClientWork'
import ContactForm from '../../components/marketing/ContactForm'
import CoreMessage from '../../components/marketing/CoreMessage'
import FeaturedDevice from '../../components/marketing/FeaturedDevice'
import Hero from '../../components/marketing/Hero'
import HowWeWork from '../../components/marketing/HowWeWork'
import Industries from '../../components/marketing/Industries'
import SystemDemonstrations from '../../components/marketing/SystemDemonstrations'
import WhatWeBuild from '../../components/marketing/WhatWeBuild'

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
      <CoreMessage />
      <WhatWeBuild />
      <FeaturedDevice />
      <SystemDemonstrations />
      <ClientWork />
      <Industries />
      <HowWeWork />
      <AboutTeam />
      <ContactForm />
    </>
  )
}
