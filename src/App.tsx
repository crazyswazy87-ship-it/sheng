import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import Catalogue from './pages/Catalogue'
import TermsOfUse from './pages/TermsOfUse'
import Word from './pages/Word'


function App() {
  return (
    <>
    
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/word/:word" element={<Word />} />
      <Route path="/catalogue" element={<Catalogue />} />
      <Route path="/terms" element={<TermsOfUse />} />
    </Routes>
    
    </>
  )
}

export default App