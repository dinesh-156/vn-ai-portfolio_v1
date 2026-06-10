import React, { useState } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { Home, Library as LibraryIcon, BarChart3, Settings as SettingsIcon, Upload, Menu, Feather } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const NAV = [
    { to: '/',         label: 'Dashboard',  icon: Home,        testid: 'nav-dashboard-link' },
    { to: '/library',  label: 'Library',    icon: LibraryIcon, testid: 'nav-library-link' },
    { to: '/cost',     label: 'Cost & Insights', icon: BarChart3, testid: 'nav-cost-link' },
    { to: '/settings', label: 'Settings',   icon: SettingsIcon, testid: 'nav-settings-link' },
];

function NavItems({ onClick }) {
    return (
        <nav className="flex flex-col gap-1 p-3" data-testid="app-side-nav">
            {NAV.map(({ to, label, icon: Icon, testid }) => (
                <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={onClick}
                    data-testid={testid}
                    className={({ isActive }) => cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                        isActive ? 'bg-primary/10 text-primary' : 'text-foreground/80 hover:bg-secondary'
                    )}
                >
                    <Icon className="h-4 w-4" />
                    {label}
                </NavLink>
            ))}
        </nav>
    );
}

export default function Layout() {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { data: cost } = useQuery({ queryKey: ['cost'], queryFn: api.cost, refetchInterval: 20000 });
    const totalUsd = cost?.total_usd ?? 0;
    const loc = useLocation();

    return (
        <div className="min-h-screen flex flex-col paper-bg paper-grain" data-testid="app-shell">
            {/* Top header strip */}
            <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
                <div className="phulkari-strip" aria-hidden />
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3">
                    <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                        <SheetTrigger asChild>
                            <Button variant="ghost" size="icon" className="lg:hidden" data-testid="mobile-nav-open-button">
                                <Menu className="h-5 w-5" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent side="left" className="w-72 p-0">
                            <div className="px-4 py-5 border-b border-border/60">
                                <Link to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2">
                                    <Feather className="h-5 w-5 text-primary" />
                                    <span className="font-gurmukhi text-2xl text-primary">ਧੁਨੀ</span>
                                    <span className="font-display text-lg">Dhvani</span>
                                </Link>
                            </div>
                            <NavItems onClick={() => setMobileOpen(false)} />
                        </SheetContent>
                    </Sheet>

                    <Link to="/" className="flex items-center gap-2" data-testid="app-logo">
                        <Feather className="h-5 w-5 text-primary hidden sm:block" />
                        <span className="font-gurmukhi text-3xl text-primary leading-none">ਧੁਨੀ</span>
                        <span className="font-display text-xl tracking-tight hidden sm:block">Dhvani</span>
                        <span className="hidden md:inline text-xs text-muted-foreground ml-2">· Punjabi Poetry Studio</span>
                    </Link>

                    <div className="ml-auto flex items-center gap-2">
                        <Link to="/cost" className="hidden md:flex items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1.5 text-xs hover:bg-secondary transition-colors" data-testid="header-budget-pill">
                            <BarChart3 className="h-3.5 w-3.5 text-primary" />
                            <span className="text-muted-foreground">Spend:</span>
                            <span className="font-medium">${totalUsd.toFixed(3)}</span>
                        </Link>
                        <Link to="/upload">
                            <Button data-testid="header-upload-button" className="gap-2">
                                <Upload className="h-4 w-4" />
                                <span className="hidden sm:inline">Upload poem</span>
                            </Button>
                        </Link>
                    </div>
                </div>
            </header>

            <div className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 flex gap-6">
                <aside className="hidden lg:block w-60 shrink-0">
                    <div className="card-soft sticky top-24">
                        <NavItems />
                    </div>
                </aside>
                <main key={loc.pathname} className="flex-1 min-w-0 relative z-10">
                    <Outlet />
                </main>
            </div>

            <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
                <div className="phulkari-strip mb-3" aria-hidden />
                <span className="font-gurmukhi text-base text-primary mr-2">ਧੁਨੀ</span>
                Dhvani · Crafted for Punjabi poets · Powered by Gemini + Sarvam AI
            </footer>
        </div>
    );
}
