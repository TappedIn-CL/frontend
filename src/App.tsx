import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Feed from './pages/Feed'
import MapPage from './pages/Map'
import Profile from './pages/Profile'
import Saved from './pages/Saved'
import EventDetail from './pages/EventDetail'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/feed" element={<Feed />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/events/:id" element={<EventDetail />} />
      </Route>
    </Routes>
  )
}

export default App
