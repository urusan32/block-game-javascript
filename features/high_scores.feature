Feature: High scores

  Scenario: No scores file
    Given there is no scores.txt
    And the game has been opened
    When I press Down, Enter
    Then I am on the scores screen
    And there are no high scores
    When I press Esc
    Then I am on the menu screen

  Scenario: Loading the scores file
    Given scores.txt contains
      """
      ABC 300 1
      this is not a score
      DEF 12400 7
      GH 5 5
      IJK minus 2
      """
    And the game has been opened
    When I press Down, Enter
    Then the high scores are
      """
      DEF 12400 7
      ABC 300 1
      """

  Scenario: Only the top 10 are kept
    Given scores.txt contains
      """
      AAA 1 0
      BBB 2 0
      CCC 3 0
      DDD 4 0
      EEE 5 0
      FFF 6 0
      GGG 7 0
      HHH 8 0
      III 9 0
      JJJ 10 0
      KKK 11 0
      """
    And the game has been opened
    When I press Down, Enter
    Then the high scores are
      """
      KKK 11 0
      JJJ 10 0
      III 9 0
      HHH 8 0
      GGG 7 0
      FFF 6 0
      EEE 5 0
      DDD 4 0
      CCC 3 0
      BBB 2 0
      """

  Scenario: Entering initials
    Given scores.txt contains
      """
      ABC 9000 4
      DEF 100 0
      """
    And a new game
    And the score is 5000
    When the stack reaches the top
    And I press N, O, Enter
    Then I am on the game over screen
    When I press Q, Backspace, W, 7, Enter
    Then I am on the scores screen
    And the high scores are
      """
      ABC 9000 4
      NOW 5000 0
      DEF 100 0
      """
    And "NOW 5000 0" is highlighted
    And scores.txt becomes
      """
      ABC 9000 4
      NOW 5000 0
      DEF 100 0
      """
    When I press Enter
    Then I am on the menu screen

  Scenario Outline: A full list
    Given scores.txt contains
      """
      AAA 1000 1
      BBB 900 1
      CCC 800 1
      DDD 700 1
      EEE 600 1
      FFF 500 1
      GGG 400 1
      HHH 300 1
      III 200 1
      JJJ 100 1
      """
    And a new game
    And the score is <score>
    When the stack reaches the top
    Then I see "<message>"
    When I press <keys>
    Then I am on the <screen> screen

    Examples:
      | score | message        | keys           | screen |
      | 101   | New high score | N, E, W, Enter | scores |
      | 100   | Game over      | Enter          | menu   |
      | 50    | Game over      | Esc            | menu   |
