import { useEffect, useState } from "react";

const CheckConnection = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="flex justify-center items-center font-medium bg-gray-300 text-blue-500 p-1">
      <p>You are Offline. Please Check Your Connection.</p>
    </div>
  );
};

export default CheckConnection;