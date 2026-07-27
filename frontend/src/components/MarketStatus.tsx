'use client';

import React, { useState, useEffect } from 'react';

export function MarketStatus() {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkMarketStatus = () => {
      const now = new Date();
      // Convert current local time to Indian Standard Time (IST, UTC+5.5)
      const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
      const istTime = new Date(utc + (3600000 * 5.5));

      const day = istTime.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
      const hours = istTime.getHours();
      const minutes = istTime.getMinutes();
      const timeInMinutes = hours * 60 + minutes;

      // Indian market is open Mon-Fri (day 1 to 5)
      const isWeekday = day >= 1 && day <= 5;
      // Market trading hours: 9:15 AM (555 mins) to 3:30 PM (930 mins) IST
      const isMarketHours = timeInMinutes >= 555 && timeInMinutes <= 930;

      setIsOpen(isWeekday && isMarketHours);
    };

    checkMarketStatus();
    const interval = setInterval(checkMarketStatus, 30000); // Update check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  if (!mounted) {
    return (
      <div className="flex items-center space-x-2 text-xs text-slate-400 select-none">
        <span>Markets:</span>
        <span className="font-semibold text-slate-500">Checking...</span>
        <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-xs text-slate-400 select-none">
      <span>Markets:</span>
      <span className={`font-semibold transition-colors duration-300 ${isOpen ? 'text-emerald-400' : 'text-rose-400'}`}>
        {isOpen ? 'NSE Open' : 'NSE Closed'}
      </span>
      <span className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`}></span>
    </div>
  );
}
