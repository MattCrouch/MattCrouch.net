import Link from "next/link";
import { slugifyTag } from "@/utils/tags";
import styles from "./styles.module.css";

export interface TagProps {
  tags: string[];
}

export const Tags = ({ tags }: TagProps) => {
  return (
    <ul className={styles.tags}>
      {tags.map((tag) => (
        <li className={styles.tag} key={tag}>
          <Link className={styles.tagLink} href={`/blog/tag/${slugifyTag(tag)}`}>
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  );
};

export default Tags;
