import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import ImageGallery from './pages/ImageGallery'
import AnnotationEditor from './pages/AnnotationEditor'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/gallery" element={<ImageGallery />} />
        <Route path="/annotate/:id" element={<AnnotationEditor />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Layout>
  )
}
