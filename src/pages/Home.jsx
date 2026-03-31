import React, { useEffect } from "react";
import Hero from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import ProcessSteps from "@/components/landing/ProcessSteps";
import VideoDemo from "@/components/landing/VideoDemo";
import ComparisonSection from "@/components/landing/ComparisonSection";
import Testimonials from "@/components/landing/Testimonials";
import Footer from "@/components/landing/Footer";

export default function Home() {
  useEffect(() => {
    if (window.location.hash === "#how-it-works") {
      const el = document.getElementById("how-it-works");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Hero />
      <div id="how-it-works">
        <HowItWorks />
      </div>
      <ProcessSteps />
      <ComparisonSection />
      <VideoDemo />
      <Testimonials />
      <Footer />
    </div>
  );
}