/**
 * Copyright 2026 Pavan Yellathakota
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * XIFTY App: Main Routing
 */

import React, { useState } from 'react'
import Dashboard from './Dashboard'
import Settings from './Settings'
import ExtensionSetup from './ExtensionSetup'

const SETUP_KEY = 'xifty_extension_setup_done'

const App = () => {
  const [currentPage, setCurrentPage] = useState<'dashboard' | 'settings'>('dashboard')
  const [showSetup, setShowSetup] = useState(() => !localStorage.getItem(SETUP_KEY))

  const dismissSetup = () => {
    localStorage.setItem(SETUP_KEY, '1')
    setShowSetup(false)
  }

  return (
    <div className="h-screen w-screen overflow-hidden">
      {currentPage === 'dashboard' ? (
        <Dashboard onNavigateToSettings={() => setCurrentPage('settings')} />
      ) : (
        <Settings onBack={() => setCurrentPage('dashboard')} />
      )}

      {showSetup && <ExtensionSetup onDone={dismissSetup} />}
    </div>
  )
}

export default App
