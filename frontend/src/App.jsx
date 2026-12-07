import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import Book from './pages/Book.jsx';
import Clinics from './pages/Clinics.jsx';
import Confirmation from './pages/Confirmation.jsx';
import Doctors from './pages/Doctors.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="doctors" element={<Doctors />} />
        <Route path="clinics" element={<Clinics />} />
        <Route path="book" element={<Book />} />
        <Route path="book/confirmed/:reference" element={<Confirmation />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
