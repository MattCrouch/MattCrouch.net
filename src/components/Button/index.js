import styled, { css } from "styled-components";

// TODO: Revise button styling - too round?
export const buttonStyles = css`
  background-color: ${(props) => props.theme.colors.background};
  border-radius: 2em;
  color: ${(props) => props.theme.colors.highlight};
  border: 0.15em solid ${(props) => props.theme.colors.highlight};
  display: inline-block;
  font-weight: 800;
  font-size: 1.2em;
  letter-spacing: 0.025em;
  line-height: 1;
  padding: 0.75em 1.25em;
  transition: background-color 0.3s ease, color 0.3s ease;

  &:hover {
    background-color: ${(props) => props.theme.colors.highlight};
    color: ${(props) => props.theme.colors.background};
  }
`;

const Button = styled.button`
  ${buttonStyles}
  appearance: none;
  border: 0;
  cursor: pointer;
`;

export default Button;
