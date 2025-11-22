import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import Login from './components/Login'
import Register from './components/Register'
import TravelList from './components/TravelList'
import TravelForm from './components/TravelForm'
import TravelDetail from './components/TravelDetail'
import MyTravels from './components/MyTravels'
import { AuthProvider, useAuth } from './context/AuthContext'
import './App.css'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  
  if (loading) {
    return <div className="loading">Загрузка...</div>
  }
  
  return user ? children : <Navigate to="/login" />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<TravelList />} />
      <Route path="/travel/:id" element={<TravelDetail />} />
      <Route 
        path="/create-travel" 
        element={
          <ProtectedRoute>
            <TravelForm />
          </ProtectedRoute>
        } 
      />
      <Route 
        path="/my-travels" 
        element={
          <ProtectedRoute>
            <MyTravels />
          </ProtectedRoute>
        } 
      />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Navbar />
          <AppRoutes />
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App

