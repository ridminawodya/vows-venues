import "../globals.css";
import Navbar from "./Navbar3";

export const metadata = {
  title: "Matchmaking Platform",
  description: "Practical, logic-driven matchmaking",
};

export default function MatchmakingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
    </>
  );
}