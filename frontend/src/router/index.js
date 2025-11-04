import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import MoviesView from '../views/MoviesView.vue'
import SeriesView from '../views/SeriesView.vue'
import MyListView from '../views/MyListView.vue'
import DetailView from '../views/DetailView.vue'
import PlayView from '../views/PlayView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import SearchResultsView from '../views/SearchResultsView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: HomeView
  },
  {
    path: '/movies',
    name: 'movies',
    component: MoviesView
  },
  {
    path: '/series',
    name: 'series',
    component: SeriesView
  },
  {
    path: '/mylist',
    name: 'mylist',
    component: MyListView
  },
  {
    path: '/detail/:id',
    name: 'detail',
    component: DetailView,
    props: true
  },
  {
    path: '/login',
    name: 'login',
    component: LoginView
  },
  {
    path: '/register',
    name: 'register',
    component: RegisterView
  },
  {
    path: '/search',
    name: 'search',
    component: SearchResultsView
  },
  {
    path: '/play/:id',
    name: 'play',
    component: PlayView,
    props: true
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router