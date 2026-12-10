import { Route, Routes } from "react-router";
import { HomePage } from "./pages/homepage";
import { Booking } from "./pages/booking";
function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<HomePage />}></Route>
        <Route path="/booking" element={<Booking />}></Route>
      </Routes>
    </main>
  );
}

export default App;
