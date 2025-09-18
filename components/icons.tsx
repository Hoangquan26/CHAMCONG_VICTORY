import { CalendarPlus, Home, Wallet, Clock, MapPin, BookOpenCheck, CheckCircle2, AlertTriangle, ClipboardCheck } from 'lucide-react';
import React from 'react';

export const I = {
  Home: (p: React.SVGProps<SVGSVGElement>) => <Home width={22} height={22} {...p} />,
  Add: (p: React.SVGProps<SVGSVGElement>) => <CalendarPlus width={22} height={22} {...p} />,
  Wallet: (p: React.SVGProps<SVGSVGElement>) => <Wallet width={22} height={22} {...p} />,
  Clock: (p: React.SVGProps<SVGSVGElement>) => <Clock width={16} height={16} {...p} />,
  Map: (p: React.SVGProps<SVGSVGElement>) => <MapPin width={16} height={16} {...p} />,
  Book: (p: React.SVGProps<SVGSVGElement>) => <BookOpenCheck width={16} height={16} {...p} />,
  Done: (p: React.SVGProps<SVGSVGElement>) => <CheckCircle2 width={14} height={14} {...p} />,
  Warn: (p: React.SVGProps<SVGSVGElement>) => <AlertTriangle width={14} height={14} {...p} />,
  Attend: (p: React.SVGProps<SVGSVGElement>) => <ClipboardCheck width={22} height={22} {...p} />,
};
