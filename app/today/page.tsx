import TodayList from '@/components/TodayList';

export default function Page() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Lịch dạy hôm nay & chấm công</h2>
      <TodayList />
      <p className="text-xs text-gray-500">Chia theo ca: sáng, chiều, tối.</p>
    </div>
  );
}

