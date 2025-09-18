import TodayList from '@/components/TodayList';

export const metadata = { title: 'Chấm công' };

export default function Page() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Chấm công & tính lương hôm nay</h2>
      <p className="text-sm text-gray-600">Chọn ngày, nhập số tiết và lương ngày (tùy chọn) để chốt công.</p>
      <TodayList />
    </div>
  );
}

