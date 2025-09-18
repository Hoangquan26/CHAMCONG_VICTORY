import ScheduleForm from '@/components/ScheduleForm';

export default function Page() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Lên lịch dạy</h2>
      <ScheduleForm />
      <p className="text-xs text-gray-500">
        Gợi ý: Thiết lập lặp theo tuần với các thứ mong muốn.
      </p>
    </div>
  );
}

