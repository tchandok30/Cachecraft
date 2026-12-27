
import { motion } from "framer-motion";

export default function StatCard({
  label,
  value,
  description,
  icon: Icon,
  loading
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="stat-card"
    >
      <div className="stat-heading">
        <span>{label}</span>
        <div className="stat-icon">
          <Icon size={18} />
        </div>
      </div>

      <div className="stat-value">
        {loading ? "—" : value}
      </div>

      <p>{description}</p>
    </motion.div>
  );
}
