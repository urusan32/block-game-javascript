Feature: Rotation

  Scenario Outline: Rotating either way
    Given a new game
    And the pieces are T
    When I press <key>
    Then the falling piece is at
      """
      <cells>
      """

    Examples:
      | key | cells           |
      | X   | 4,0 4,1 5,1 4,2 |
      | Up  | 4,0 4,1 5,1 4,2 |
      | Z   | 4,0 3,1 4,1 4,2 |

  Scenario: Four turns come back to the start
    Given a new game
    And the pieces are L
    When I press X x4
    Then the falling piece is at
      """
      5,0 3,1 4,1 5,1
      """

  Scenario: The top of the board blocks an I piece until it has fallen one row
    Given a new game
    And the pieces are I
    When I press X
    Then the falling piece is at
      """
      3,0 4,0 5,0 6,0
      """
    When 800 ms pass
    And I press X
    Then the falling piece is at
      """
      5,0 5,1 5,2 5,3
      """

  Scenario: The wall pushes the piece sideways
    Given a new game
    And the pieces are T
    When I press X
    And I press Left x5
    And I press Z
    Then the falling piece is at
      """
      1,0 0,1 1,1 2,1
      """

  Scenario: Left is tried before right
    Given a new game
    And the pieces are T
    And column 4 is filled up to row 2
    When I press X
    Then the falling piece is at
      """
      3,0 3,1 4,1 3,2
      """

  Scenario: Nothing happens when no shift fits
    Given a new game
    And the pieces are T
    And column 2 is filled up to row 2
    And column 3 is filled up to row 2
    And column 4 is filled up to row 2
    And column 5 is filled up to row 2
    And column 6 is filled up to row 2
    And column 1 is filled up to row 2
    And column 7 is filled up to row 2
    When I press X
    Then the falling piece is at
      """
      4,0 3,1 4,1 5,1
      """
