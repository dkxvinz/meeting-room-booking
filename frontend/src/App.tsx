import { Route, Routes } from "react-router";
import { HomePage } from "./pages/homepage.tsx";
import { Booking } from "./pages/booking.tsx";

export function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<HomePage />}></Route>
        <Route path="/booking" element={<Booking />}></Route>
      </Routes>
    </main>
  );
}
