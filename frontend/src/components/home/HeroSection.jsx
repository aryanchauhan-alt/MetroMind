import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

function HeroSection() {
  return (
    <div className="w-full flex flex-col pt-12">
      <div className="marquee-container mb-8">
        <div className="marquee-content text-thonik-black">
          THE POWER OF DESIGN • URBAN ALGORITHMS • GO FOR IMPACT • THE POWER OF DESIGN • URBAN ALGORITHMS • GO FOR IMPACT • 
        </div>
      </div>

      <div className="px-6 max-w-screen-2xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 mb-24">
        <div className="lg:col-span-8">
          <motion.h1 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-thonik-black"
          >
            METRO<br/>MIND
          </motion.h1>
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-full h-4 bg-thonik-black my-8"
          />
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="text-3xl lg:text-5xl font-display font-bold max-w-4xl text-thonik-black leading-tight"
          >
            From raw data to urban intelligence. We strike a balance between algorithmic complexity and pragmatic visual resolutions.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
            className="mt-12 flex flex-wrap gap-6"
          >
            <Link to="/algorithms" className="btn btn-primary text-3xl px-12 py-6">
              START ENGINE <ArrowRight className="w-10 h-10" />
            </Link>
            <Link to="/routing" className="btn btn-secondary text-3xl px-12 py-6">
              VIEW ROUTING
            </Link>
          </motion.div>
        </div>
        
        <div className="lg:col-span-4 hidden lg:block">
          <div className="w-full h-full border-8 border-thonik-black zebra-bg-red flex flex-col justify-end p-8">
            <h2 className="text-thonik-white bg-thonik-black p-4 inline-block w-auto text-6xl">IMPACT</h2>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HeroSection
