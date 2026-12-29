import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import ErrorBoundary from './components/ErrorBoundary'
import LoadingScreen from './components/LoadingScreen'
import ResumeButton from './components/ResumeButton'
import Hero from './components/Hero'
import About from './components/About'
import Skills from './components/Skills'
import Projects from './components/Projects'
import Footer from './components/Footer'
import Timeline from './components/Timeline'
import GitHubSection from './components/GitHubSection'

const App = () => {
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  return (
    <ErrorBoundary>
      <AnimatePresence mode="wait">
        {isLoading && <LoadingScreen />}
      </AnimatePresence>

      {!isLoading && (
        <>
          <p className="absolute top-0 inset-x-0 z-40 px-4 pt-2 text-center text-[11px] text-gray-500">
            Archived snapshot of an earlier portfolio. Current site:{' '}
            <a
              href="https://www.sreecharandesu.in"
              className="underline underline-offset-2 hover:text-gray-800"
            >
              sreecharandesu.in
            </a>
          </p>
          <Hero />
          <About />
          <Projects />
          <Skills />
          <Timeline />
          <GitHubSection />
          <Footer />
          <ResumeButton />
        </>
      )}
    </ErrorBoundary>
  )
}

export default App