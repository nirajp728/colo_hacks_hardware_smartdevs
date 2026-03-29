import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import socket from '../socket'; // 👈 Import your existing socket instance

export default function SecurityMonitor() {
  const navigate = useNavigate();
  const location = useLocation();

  // Track state exactly as before
  const pathRef = useRef(location.pathname);
  const prevRfid = useRef(0);
  const prevIr = useRef(0);
  const toastIdIr = useRef(null);

  useEffect(() => {
    pathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    // This function triggers INSTANTLY when the backend calls io.emit()
    const handleSecurityUpdate = (data) => {
      // Ensure we received a valid array from the socket
      if (!Array.isArray(data) || data.length < 2) return;

      const rfid = data[0];
      const ir = data[1];
      const currentPath = pathRef.current;

      // ==========================================
      // 1. HANDLE IR SENSOR (Intruder)
      // ==========================================
      if (ir === 1) {
        if (!toastIdIr.current) {
          toastIdIr.current = toast.error("Intruder alert!", { duration: Infinity, id: 'ir-alert' });
        }
        if (currentPath !== '/authorizeYourself' && currentPath !== '/intruder') {
          navigate('/intruder');
        }
      } else if (ir === 0 && prevIr.current === 1) {
        if (toastIdIr.current) {
          toast.dismiss(toastIdIr.current);
          toastIdIr.current = null;
        }
        if (currentPath === '/intruder') {
          const token = localStorage.getItem('token');
          navigate(token ? '/' : '/login');
        }
      }

      // ==========================================
      // 2. HANDLE RFID SENSOR
      // ==========================================
      if (rfid === 1 && prevRfid.current !== 1) {
        if (currentPath === '/authorizeYourself') {
          toast.error("You are an unauthorized person so you can't proceed.", { id: 'unauth-toast' });
        } else if (currentPath !== '/unauthorized') {
          toast.error("You are not an authorized person so you can't enter.", { id: 'unauth-toast' });
          navigate('/unauthorized');
        }
      }

      if (rfid === 2 && prevRfid.current !== 2) {
        toast.success("Authorized person has entered the room.", { id: 'auth-toast' });
        sessionStorage.setItem('doorUnlocked', 'true');

        if (currentPath === '/authorizeYourself' || currentPath === '/unauthorized' || currentPath === '/intruder') {
          navigate('/login');
        }
      }

      // Save state for the next update
      prevIr.current = ir;
      prevRfid.current = rfid;
    };

    // 🎧 Listen for the specific security event
    socket.on('security:update', handleSecurityUpdate);

    // Cleanup the listener when the component unmounts
    return () => {
      socket.off('security:update', handleSecurityUpdate);
    };
  }, [navigate]);

  return null; 
}