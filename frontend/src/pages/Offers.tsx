import { useAuth } from "../context/AuthContext";
import EmployerOffers from "./EmployerOffers";
import WorkerOffers from "./WorkerOffers";

/** Ruta /ofertas: muestra la vista que corresponde al rol del usuario. */
export default function Offers() {
  const { user } = useAuth();
  if (!user) return null;
  return user.rol === "empleador" ? <EmployerOffers /> : <WorkerOffers />;
}
