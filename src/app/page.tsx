import React from "react";
import type { Metadata } from "next";
import NewHomeHeader from "@/components/home-new/NewHomeHeader";
import NewHeroSlider from "@/components/home-new/NewHeroSlider";
import NewBenefitsStrip from "@/components/home-new/NewBenefitsStrip";
import NewBrandSection from "@/components/home-new/NewBrandSection";
import NewCategorySection from "@/components/home-new/NewCategorySection";
import NewTopDealsSection from "@/components/home-new/NewTopDealsSection";
import NewBestSellersSection from "@/components/home-new/NewBestSellersSection";
import NewWhyChooseSection from "@/components/home-new/NewWhyChooseSection";
import NewTestimonialsSection from "@/components/home-new/NewTestimonialsSection";
import NewContactStrip from "@/components/home-new/NewContactStrip";
import NewFooter from "@/components/home-new/NewFooter";
import styles from "./home-new/HomeNew.module.css";

export const metadata: Metadata = {
  title: "Skill Store | High Pressure Washers, Power Tools & Accessories",
  description:
    "Shop genuine TUQO, Mitsuki, and Metso high-pressure washers, vacuum cleaners, foam cannons, hoses, spray guns, and spare parts across India.",
};

export default function Home() {
  return (
    <div className={styles.homeNewScope}>
      <NewHomeHeader />
      <main style={{ flexGrow: 1, backgroundColor: "#ffffff" }}>
        <NewHeroSlider />
        <NewBenefitsStrip />
        <NewBrandSection />
        <NewCategorySection />
        <NewTopDealsSection />
        <NewBestSellersSection />
        <NewWhyChooseSection />
        <NewTestimonialsSection />
        <NewContactStrip />
      </main>
      <NewFooter />
    </div>
  );
}
