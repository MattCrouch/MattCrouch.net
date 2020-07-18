import styled from "styled-components";

export const Grid = styled.div`
  max-width: 80rem;
  width: 100%;
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  column-gap: 1rem;
  padding: 1rem;
  margin: 0 auto;
`;

export default Grid;
