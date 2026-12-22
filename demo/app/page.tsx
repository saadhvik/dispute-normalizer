import { savedOnly } from "@/lib/mode";
import { LiveDemo } from "./live-demo";
import { SavedDemo } from "./saved-demo";

export default function Home() {
  return savedOnly ? <SavedDemo /> : <LiveDemo />;
}
