import styles from "./styles.module.css";

export interface TagProps {
  tags: string[];
}

export const Tags = ({ tags }: TagProps) => {
  return (
    <ul className={styles.tags}>
      {tags.map((tag) => (
        <li className={styles.tag} key={tag}>
          {tag}
        </li>
      ))}
    </ul>
  );
};

export default Tags;
