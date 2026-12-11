Feature: Scoring and levels

  Scenario Outline: Clearing lines
    Given a new game at level <level>
    And the pieces are I
    And the stack is
      """
      <row1>
      <row2>
      <row3>
      <row4>
      """
    When <tick> ms pass
    And I press X
    And I press Right x4
    And I press Space
    Then the lines shown is <lines>
    # 2 points for each of the 16 rows dropped
    And the score shown is <score>

    Examples:
      | level | tick | row1       | row2       | row3       | row4       | lines | score |
      | 0     | 800  | xxxxxxxx.. | xxxxxxxx.. | xxxxxxxx.. | xxxxxxxxx. | 1     | 132   |
      | 0     | 800  | xxxxxxxx.. | xxxxxxxx.. | xxxxxxxxx. | xxxxxxxxx. | 2     | 332   |
      | 0     | 800  | xxxxxxxx.. | xxxxxxxxx. | xxxxxxxxx. | xxxxxxxxx. | 3     | 532   |
      | 0     | 800  | xxxxxxxxx. | xxxxxxxxx. | xxxxxxxxx. | xxxxxxxxx. | 4     | 832   |
      | 3     | 550  | xxxxxxxxx. | xxxxxxxxx. | xxxxxxxxx. | xxxxxxxxx. | 4     | 3232  |

  Scenario: Rows above a cleared line move down
    Given a new game
    And the pieces are O
    And the stack is
      """
      x.........
      xxxx..xxxx
      .x........
      xxxx..xxxx
      """
    And column 4 is filled up to row 18
    And column 5 is filled up to row 18
    When I press Space
    Then the lines shown is 2
    And the bottom of the play area is
      """
      ..........
      ..........
      x...xx....
      .x..xx....
      """

  Scenario: The clear that reaches a new level scores at the old one
    Given a new game
    And 9 lines have been cleared
    And the pieces are O
    And the stack is
      """
      xxxx..xxxx
      """
    When I press Space
    Then the lines shown is 10
    And the level shown is 1
    And the score shown is 136

  Scenario: The level counts up from the starting level
    Given a new game at level 5
    And 29 lines have been cleared
    And the pieces are O
    And the stack is
      """
      xxxx..xxxx
      """
    Then the level shown is 7
    When I press Space
    Then the level shown is 8
