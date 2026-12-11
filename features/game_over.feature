Feature: Spawning and game over

  Scenario Outline: A blocked piece starts somewhere else
    Given a new game
    And column <a> is filled up to row 1
    And column <b> is filled up to row 1
    And the pieces are O
    Then the falling piece is at
      """
      <cells>
      """

    Examples:
      | a | b | cells           |
      | 5 | 5 | 3,0 4,0 3,1 4,1 |
      | 4 | 4 | 5,0 6,0 5,1 6,1 |
      | 4 | 6 | 2,0 3,0 2,1 3,1 |
      | 3 | 5 | 6,0 7,0 6,1 7,1 |

  Scenario: The scan goes all the way to the wall
    Given a new game
    And column 1 is filled up to row 1
    And column 3 is filled up to row 1
    And column 5 is filled up to row 1
    And column 7 is filled up to row 1
    And the pieces are O
    Then the falling piece is at
      """
      8,0 9,0 8,1 9,1
      """

  Scenario: The game ends when there is nowhere to start
    Given a new game
    And the score is 1234
    When the stack reaches the top
    Then I am on the game over screen
    And I see "Game over"
    And I see "Final score 1234"
