import HeroSection from '../components/home/HeroSection'
import { motion } from 'framer-motion'

function LandingPage() {
  const features = [
    {
      title: "URBAN SCALE",
      description: "Massive city graphs processed in real-time.",
      color: "bg-thonik-black",
      textColor: "text-thonik-white"
    },
    {
      title: "LIVE RACE",
      description: "Compare AI and Classical algorithms head-to-head.",
      color: "bg-thonik-accent",
      textColor: "text-thonik-black"
    },
    {
      title: "BRUTAL SPEED",
      description: "No latency. Instant pathfinding visualization.",
      color: "bg-thonik-white",
      textColor: "text-thonik-black"
    }
  ]

  return (
    <div className="flex flex-col min-h-screen bg-thonik-white">
      <HeroSection />
      
      <div className="w-full border-t-8 border-thonik-black mt-12 flex">
        {features.map((feature, i) => (
          <div key={i} className={`flex-1 ${feature.color} ${feature.textColor} p-12 border-r-8 border-thonik-black last:border-r-0 flex flex-col justify-between min-h-[400px]`}>
            <h2 className="text-5xl lg:text-7xl mb-8 break-words">{feature.title}</h2>
            <p className="font-sans font-bold text-2xl">{feature.description}</p>
          </div>
        ))}
      </div>
      
      <div className="w-full bg-thonik-black text-thonik-white p-24 text-center border-t-8 border-thonik-white">
        <h1 className="mb-12">CONNECT</h1>
        <a href="mailto:contact@metromind.com" className="btn btn-primary inline-flex text-4xl py-6 px-16">
          GET IN TOUCH
        </a>
      </div>
    </div>
  )
}

export default LandingPage
