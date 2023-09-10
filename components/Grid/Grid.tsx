import styles from "./styles.module.css";

export const Grid = ({ children, className, dangerouslySetInnerHTML }: any) => {
  return (
    <div
      className={[styles.grid, className].join(" ")}
      dangerouslySetInnerHTML={dangerouslySetInnerHTML}
    >
      {children}
    </div>
  );
};

export default Grid;
