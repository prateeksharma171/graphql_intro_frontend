import { gql } from "@apollo/client";

export const GET_USERS = gql`
  query GetUsers(
    $search: String
    $role: String
    $minAge: Int
    $maxAge: Int
    $sort: String
    $page: Int
    $limit: Int
  ) {
    users(
      search: $search
      role: $role
      minAge: $minAge
      maxAge: $maxAge
      sort: $sort
      page: $page
      limit: $limit
    ) {
      success
      message
      total
      user {
        _id
        name
        email
        password
        role
        googleId
        avatar
        age
        createdAt
        updatedAt
      }
    }
  }
`;

export const CREATE_USER = gql`
  mutation CreateUser(
    $name: String!
    $email: String!
    $password: String!
    $role: String!
    $age: Int
  ) {
    createUser(
      name: $name
      email: $email
      password: $password
      role: $role
      age: $age
    ) {
      success
      message
      user {
        _id
        name
      }
    }
  }
`;

export const UPDATE_USER = gql`
  mutation UpdateUser(
    $id: ID!
    $name: String
    $email: String
    $role: String
    $age: Int
  ) {
    updateUser(id: $id, name: $name, email: $email, role: $role, age: $age) {
      success
      message
      user {
        _id
        name
      }
    }
  }
`;

export const DELETE_USER = gql`
  mutation DeleteUser($id: ID!) {
    deleteUser(id: $id) {
      success
      message
    }
  }
`;
