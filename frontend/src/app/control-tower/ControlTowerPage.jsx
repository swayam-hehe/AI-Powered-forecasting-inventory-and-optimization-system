
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Calendar, MapPin, Activity, TrendingUp, Cloud, Thermometer,
    Camera, Scan, Shield, Server, Bell, Lightbulb, User, Settings,
    LogOut, Menu, Zap, LineChart, Brain, AlertTriangle, Package, Store, Eye,
    ArrowRightLeft
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import Sidebar from '@/components/Sidebar';
import ThemeToggle from '@/components/ThemeToggle';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AlertContent } from '@/components/alert-sidebar';
import { useAuth } from '@/context/AuthContext';

const ControlTowerPage = () => {
    const navigate = useNavigate();
    const { role } = useAuth();

    // Data Structure for Partitions
    const partitions = [
        {
            title: "Demand & Market Intelligence",
            description: "Retail research shows demand signals must be contextualized before forecasting.",
            id: "demand",
            cards: [
                {
                    title: "Event Intelligence",
                    icon: Calendar,
                    description: "Track city-level events influencing demand spikes",
                    metrics: ["Active events: 3", "High-impact alerts: 1"],
                    action: "Event Calendar Page",
                    path: "/control-tower/event-intelligence"
                },
                {
                    title: "Trend Intelligence",
                    icon: Activity,
                    description: "Monitor product and city-level demand momentum",
                    metrics: ["Trend sparkline available"],
                    action: "Trend Analysis Page",
                    path: "/control-tower/trend-intelligence"
                },
                {
                    title: "Weather Intelligence",
                    icon: Cloud,
                    description: "Forecast weather-driven demand and spoilage risks",
                    metrics: ["7-day condition strip"],
                    action: "Weather Tracker Page",
                    path: "/control-tower/weather-intelligence"
                }
            ]
        },
        {
            title: "Planning & Simulation",
            description: "Advanced simulation tools for strategic decision support.",
            id: "forecasting",
            cards: [
                {
                    title: "Scenario Planning",
                    icon: Brain,
                    description: "Simulate demand under events and weather changes",
                    metrics: ["Scenario Planner Active"],
                    action: "Open Simulator",
                    path: "/control-tower/scenario-planning",
                    badge: "Beta"
                }
            ]
        },
    ];

    // Admin Only Section
    if (role === 'admin') {
        partitions.push({
            title: "Administrative Oversight",
            description: "Centralized monitoring for store operations and financial compliance.",
            id: "admin",
            cards: [
                {
                    title: "Store Transactions",
                    icon: ArrowRightLeft,
                    description: "Comprehensive log of all transactions across all checkout lanes",
                    metrics: ["Real-time feed", "8 Lanes active"],
                    action: "Audit Transactions",
                    path: "/control-tower/admin-transactions",
                    badge: "Admin"
                }
            ]
        });
