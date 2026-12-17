import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import EmergingIssues from './pages/EmergingIssues.jsx'
import DepartmentActionCentre from './pages/DepartmentActionCentre.jsx'
import FeedbackExplorer from './pages/FeedbackExplorer.jsx'
import Overview from './pages/Overview.jsx'
import RegionalIntelligence from './pages/RegionalIntelligence.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="feedback" element={<FeedbackExplorer />} />
          <Route path="regions" element={<RegionalIntelligence />} />
          <Route path="issues" element={<EmergingIssues />} />
          <Route path="actions" element={<DepartmentActionCentre />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
