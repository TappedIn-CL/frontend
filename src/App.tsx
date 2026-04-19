import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Feed from './pages/Feed'
import MapPage from './pages/Map'
import Profile from './pages/Profile'
import Saved from './pages/Saved'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Register />} />
        <Route path="/home" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/feed" element={<Feed />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/saved" element={<Saved />} />
      </Route>
    </Routes>
  )
}

export default App
