import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Bio from "@/components/Bio";
import Process from "@/components/Process";
import Systems from "@/components/Systems";
import Craft from "@/components/Craft";
import Work from "@/components/Work";
import About from "@/components/About";
import Footer from "@/components/Footer";
import Effects from "@/components/Effects";
import Chat from "@/components/Chat";

export default function Page() {
  return (
    <>
      <Nav />
      <Hero />
      <main className="sheet" id="main">
        <Bio />
        <Process />
        <Systems />
        <Craft />
        <Work />
        <About />
        <Footer />
      </main>
      <Effects />
      <Chat />
    </>
  );
}
