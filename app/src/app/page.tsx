import { Audiences } from "@/components/landing/audiences";
import { Closing } from "@/components/landing/closing";
import { Faq } from "@/components/landing/faq";
import { Guarantee } from "@/components/landing/guarantee";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Problem } from "@/components/landing/problem";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Problem />
      <HowItWorks />
      <Guarantee />
      <Audiences />
      <Faq />
      <Closing />
    </>
  );
}
